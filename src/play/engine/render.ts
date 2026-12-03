import * as THREE from 'three'

// Renders the scene at low resolution, then a full-screen pass turns it into
// two colours: luminance against an 8x8 Bayer threshold, plus depth-edge
// outlines so silhouettes read even where the dither is flat.

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 res; uniform vec3 ink; uniform vec3 lit;
uniform float near; uniform float far; uniform float invert; uniform float noise; uniform float time; uniform float fade;
uniform float etch; uniform float dark;
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5 * a) * .25 + bayer2(a); }
float lin(vec2 uv){ float z = texture2D(tDepth, uv).r * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Engraving: tone is built from line layers instead of dots. Light = paper,
// then a 45deg hatch, then a cross-hatch, then horizontal fill, then solid ink.
// A little Bayer jitter on the tone keeps the layer edges from banding hard.
float engrave(vec2 c, float l){
  l += (bayer4(c) - .5) * .09;
  float p = 5.;
  float d1 = mod(c.x + c.y, p);
  float d2 = mod(c.x - c.y + 4096., p);
  float d3 = mod(c.y, 3.);
  float bit = 1.;
  if (l < .80) bit *= step(1., d1);
  if (l < .58) bit *= step(1., d2);
  if (l < .40) bit *= step(1., d3);
  if (l < .24) bit *= step(2., d1);
  if (l < .10) bit = 0.;
  return bit;
}
void main(){
  vec2 cell = floor(vUv * res);
  vec2 uv = (cell + .5) / res;
  vec2 px = 1. / res;
  vec3 c = texture2D(tColor, uv).rgb;
  float l = dot(c, vec3(.299, .587, .114));
  l = clamp(pow(l, .85) * 1.1 - .02, 0., 1.) * (1. - fade);
  float d = lin(uv);
  float dl = lin(uv - vec2(px.x, 0.)), dr = lin(uv + vec2(px.x, 0.));
  float du = lin(uv + vec2(0., px.y)), dd = lin(uv - vec2(0., px.y));
  float lap = abs(dl + dr + du + dd - 4. * d) / max(d, .001);
  float edge = step(.09, lap) * (1. - smoothstep(16., 30., d)) * (1. - fade);
  // In a dark place outlines only show where some light falls.
  if (dark > 0.) {
    float n = max(l, max(max(dot(texture2D(tColor, uv - vec2(px.x, 0.)).rgb, vec3(.33)), dot(texture2D(tColor, uv + vec2(px.x, 0.)).rgb, vec3(.33))), max(dot(texture2D(tColor, uv - vec2(0., px.y)).rgb, vec3(.33)), dot(texture2D(tColor, uv + vec2(0., px.y)).rgb, vec3(.33)))));
    edge *= step(dark * .05, n);
  }
  float th = bayer8(cell) * .98 + .01;
  if (noise > 0.) th = mix(th, hash(cell + fract(time) * 91.7), noise);
  float bit = etch > .5 ? engrave(cell, l) : (l > th ? 1. : 0.);
  if (etch > .5 && noise > 0.) bit = mix(bit, hash(cell + fract(time) * 91.7) > .5 ? 1. : 0., step(.5, noise * hash(cell * 1.7 + time)));
  bit = max(bit, edge);
  bit = mix(bit, 1. - bit, invert);
  gl_FragColor = vec4(mix(ink, lit, bit), 1.);
}`

export type Grain = 'fine' | 'medium' | 'coarse'
export type RenderStyle = 'etch' | 'dots'
/** Dither rows across the screen height for each grain setting (more rows = finer dots). */
const GRAIN_ROWS: Record<Grain, number> = { fine: 640, medium: 480, coarse: 360 }

export interface Palette { name: string; ink: string; lit: string }
/** Amber is the game's identity; the rest are a reward for clearing the six floors. */
export const PALETTES: Palette[] = [
  { name: 'Amber', ink: '#130f0c', lit: '#ff8a4c' },
  { name: 'Bone', ink: '#1a1c21', lit: '#ebe4d3' },
  { name: 'Blueprint', ink: '#0b1a2e', lit: '#cfe3f2' },
  { name: 'Moss', ink: '#10160f', lit: '#b9cf8a' },
]

export class DitherRenderer {
  readonly renderer: THREE.WebGLRenderer
  readonly post: THREE.ShaderMaterial
  private readonly rt: THREE.WebGLRenderTarget
  private readonly postScene = new THREE.Scene()
  private readonly postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly camera: THREE.PerspectiveCamera
  private grain: Grain

  constructor(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera, grain: Grain = 'fine') {
    THREE.ColorManagement.enabled = false
    this.camera = camera
    this.grain = grain
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    // Hard shadows: in two colours a soft penumbra would only turn into noise.
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.BasicShadowMap
    const depth = new THREE.DepthTexture(1, 1)
    this.rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: depth })
    this.post = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.rt.texture }, tDepth: { value: depth },
        res: { value: new THREE.Vector2(1, 1) },
        ink: { value: new THREE.Color() }, lit: { value: new THREE.Color() },
        near: { value: camera.near }, far: { value: camera.far },
        invert: { value: 0 }, noise: { value: 0 }, time: { value: 0 }, fade: { value: 0 }, etch: { value: 1 }, dark: { value: 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: FRAG,
      depthTest: false, depthWrite: false,
    })
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post))
    this.resize()
  }

  setPalette(p: Palette) {
    this.post.uniforms.ink.value.set(p.ink)
    this.post.uniforms.lit.value.set(p.lit)
  }

  setGrain(g: Grain) { this.grain = g; this.auto = 0; this.resize() }

  /** 0 = full quality, 2 = cheapest. Steps the grain down on machines that cannot keep up. */
  private auto = 0
  get level() { return this.auto }
  degrade() {
    if (this.auto >= 2) return false
    this.auto++
    this.resize()
    return true
  }

  /** 'etch' = engraved line hatching (default), 'dots' = ordered dither. */
  setStyle(s: RenderStyle) { this.post.uniforms.etch.value = s === 'etch' ? 1 : 0 }

  private rows() { return Math.min(GRAIN_ROWS[this.grain], [Infinity, GRAIN_ROWS.medium, GRAIN_ROWS.coarse][this.auto]) }

  resize() {
    // Work in device pixels so a dot can be a single physical pixel on HiDPI
    // screens. Each dot is a whole number of device pixels, so the grid stays even.
    const dpr = Math.min(devicePixelRatio || 1, this.auto ? 1 : 2)
    const w = innerWidth, h = innerHeight
    const dh = Math.round(h * dpr)
    const px = Math.max(1, Math.round(dh / this.rows()))
    const W = Math.ceil((w * dpr) / px), H = Math.ceil(dh / px)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.rt.setSize(W, H)
    this.post.uniforms.res.value.set(W, H)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  render(scene: THREE.Scene, fx: { invert: number; noise: number; time: number; fade: number; dark: number }) {
    const u = this.post.uniforms
    u.invert.value = fx.invert; u.noise.value = fx.noise; u.time.value = fx.time; u.fade.value = fx.fade; u.dark.value = fx.dark
    this.renderer.setRenderTarget(this.rt)
    this.renderer.render(scene, this.camera)
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.postScene, this.postCam)
  }
}
