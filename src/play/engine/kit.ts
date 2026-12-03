import * as THREE from 'three'

// Shared building blocks for floors. Everything is procedural: grey Lambert
// shapes that the dither pass turns into 1-bit art, so there is no asset
// pipeline to maintain.

/** `y0`/`y1` limit a collider to a height range; without them it is a full-height wall. */
export interface AABB { x0: number; x1: number; z0: number; z1: number; y0?: number; y1?: number }
/** Something to stand on. One-way: the player can come up through it. */
export interface Platform { x0: number; x1: number; z0: number; z1: number; top: number; off?: boolean }
export interface Bounds { x0: number; x1: number; z0: number; z1: number }

/** Something the crosshair can land on. Floors create these; the engine displays and triggers them. */
export interface Target {
  label: () => string
  peek?: () => string
  use: () => void
}

/** Word-wrap for canvases: Latin words stay whole, CJK breaks per character. */
export function wrapText(g: CanvasRenderingContext2D, text: string, max: number) {
  const rows: string[] = []
  let cur = ''
  for (const tok of text.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g) ?? []) {
    if (cur && g.measureText(cur + tok).width > max) { rows.push(cur.trimEnd()); cur = tok.trim() } else cur += tok
  }
  if (cur.trim()) rows.push(cur)
  return rows
}
export const CANVAS_TYPE = '"Courier Prime", "Noto Serif TC", "Microsoft JhengHei", monospace'
export const CANVAS_STENCIL = '"Big Shoulders Stencil", "Noto Sans TC", "Microsoft JhengHei", Impact, sans-serif'

/** Standard panel: rule, stencilled head, typed body. White on black, or inverted like paper. */
export function paintPanel(g: CanvasRenderingContext2D, W: number, H: number, head: string, body: string, size = 26, invert = false) {
  const bg = invert ? '#fff' : '#000', fg = invert ? '#000' : '#fff'
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(5, 5, W - 10, H - 10)
  g.fillStyle = fg; g.textAlign = 'left'
  let y = 18
  if (head) {
    let hs = Math.round(size * 1.6)
    do { g.font = `800 ${hs}px ${CANVAS_STENCIL}`; hs -= 2 } while (hs > 12 && g.measureText(head).width > W - 40)
    y += hs + 2; g.fillText(head, 20, y); y += 12; g.fillRect(20, y, W - 40, 2)
  }
  g.font = `700 ${size}px ${CANVAS_TYPE}`
  for (const para of body.split('\n')) for (const row of wrapText(g, para, W - 40)) { y += size * 1.3; g.fillText(row, 20, y) }
}

const geoCache = new Map<string, THREE.BoxGeometry>()
function boxGeo(w: number, h: number, d: number) {
  const k = `${w}|${h}|${d}`
  let g = geoCache.get(k)
  if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g) }
  return g
}

export const lambert = (c: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra })

export class Kit {
  readonly scene = new THREE.Scene()
  readonly colliders: AABB[] = []
  readonly interact: THREE.Object3D[] = []
  readonly platforms: Platform[] = []
  /** Places a held thing can be thrown into. `name()` is null while that makes no sense. */
  readonly throws: { pos: THREE.Vector3; name: () => string | null; use: () => void }[] = []
  /** Small self-running props; the game calls these every frame. */
  readonly tickers: ((dt: number, time: number) => void)[] = []
  readonly mat = {
    wall: lambert(0x6a6a6a), dark: lambert(0x3a3a3a), metal: lambert(0xd8d8d8), mid: lambert(0x9e9e9e),
    bright: new THREE.MeshBasicMaterial({ color: 0xffffff }), off: new THREE.MeshBasicMaterial({ color: 0x202020 }),
  }

  constructor(fogNear = 9, fogFar = 34) {
    this.scene.background = new THREE.Color(0x000000)
    this.scene.fog = new THREE.Fog(0x000000, fogNear, fogFar)
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, collide = false, parent: THREE.Object3D = this.scene) {
    const m = new THREE.Mesh(boxGeo(w, h, d), mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    if (collide) this.collide(x, z, w, d)
    return m
  }

  /** Cylinder, cast/receive shadows on. */
  cyl(rTop: number, rBot: number, h: number, x: number, y: number, z: number, mat: THREE.Material, seg = 14, parent: THREE.Object3D = this.scene) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat)
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true
    parent.add(m)
    return m
  }

  /** Spotlight aimed at a point. Shadow-casting spots are what give the 1-bit render its depth. */
  spot(from: THREE.Vector3Like, to: THREE.Vector3Like, intensity: number, angle = 0.6, shadow = true, distance = 22) {
    const s = new THREE.SpotLight(0xffffff, intensity, distance, angle, 0.35, 1)
    s.position.set(from.x, from.y, from.z)
    s.target.position.set(to.x, to.y, to.z)
    if (shadow) {
      s.castShadow = true
      const size = matchMedia('(pointer: coarse)').matches ? 512 : 1024
      s.shadow.mapSize.set(size, size)
      s.shadow.bias = -0.0015
      s.shadow.camera.near = 0.5
    }
    this.scene.add(s, s.target)
    return s
  }

  /** A fake volumetric beam: an additive, open cone from `from` towards `to`. */
  beam(from: THREE.Vector3, to: THREE.Vector3, radius: number, opacity = 0.07) {
    const len = from.distanceTo(to)
    const g = new THREE.CylinderGeometry(radius * 0.15, radius, len, 20, 1, true)
    g.translate(0, -len / 2, 0)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))
    m.position.copy(from)
    m.lookAt(to); m.rotateX(-Math.PI / 2)
    this.scene.add(m)
    return m
  }

  /** A shaft of light through a window: a slanted additive slab. */
  shaft(center: THREE.Vector3, dir: THREE.Vector3, w: number, h: number, len: number, opacity = 0.06) {
    const g = new THREE.BoxGeometry(w, h, len)
    g.translate(0, 0, len / 2)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
    m.position.copy(center)
    m.lookAt(center.clone().add(dir))
    this.scene.add(m)
    return m
  }

  /** Slow-drifting dust motes inside a box; returns an updater. */
  dust(b: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }, n = 120) {
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = b.x0 + Math.random() * (b.x1 - b.x0)
      pos[i * 3 + 1] = b.y0 + Math.random() * (b.y1 - b.y0)
      pos[i * 3 + 2] = b.z0 + Math.random() * (b.z1 - b.z0)
      seed[i] = Math.random() * 100
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.6 }))
    pts.frustumCulled = false
    this.scene.add(pts)
    return (dt: number, time: number) => {
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] + dt * (0.05 + 0.04 * Math.sin(seed[i]))
        if (y > b.y1) y = b.y0
        pos[i * 3 + 1] = y
        pos[i * 3] += Math.sin(time * 0.3 + seed[i]) * dt * 0.06
      }
      geo.attributes.position.needsUpdate = true
    }
  }

  /** A sagging cable between two points. */
  cable(a: THREE.Vector3, b: THREE.Vector3, sag = 0.8, r = 0.035, mat: THREE.Material = this.mat.dark) {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const p = a.clone().lerp(b, t)
      p.y -= Math.sin(t * Math.PI) * sag
      pts.push(p)
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5), mat)
    m.castShadow = true
    this.scene.add(m)
    return m
  }

  /** Railing along a straight run: posts plus a top and mid rail. */
  railing(x0: number, z0: number, x1: number, z1: number, y: number, h = 1.05) {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(2, Math.round(len / 1.4))
    const ang = Math.atan2(x1 - x0, z1 - z0)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      this.box(0.06, h, 0.06, x0 + (x1 - x0) * t, y + h / 2, z0 + (z1 - z0) * t, this.mat.metal)
    }
    for (const yy of [y + h, y + h * 0.5]) {
      const r = this.box(0.05, 0.05, len, (x0 + x1) / 2, yy, (z0 + z1) / 2, this.mat.metal)
      r.rotation.y = ang
    }
  }

  /** A canvas screen that redraws itself every `every` seconds. Returns an updater. */
  screen(w: number, h: number, px: [number, number], draw: (g: CanvasRenderingContext2D, time: number) => void, every = 0.25) {
    const c = document.createElement('canvas'); c.width = px[0]; c.height = px[1]
    const g = c.getContext('2d')
    const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false }))
    this.scene.add(mesh)
    let acc = every
    const update = (dt: number, time: number) => {
      acc += dt
      if (acc < every || !g) return
      acc = 0
      draw(g, time)
      tex.needsUpdate = true
    }
    return { mesh, update }
  }

  /** A canvas plane drawn on demand: call `redraw()` whenever its content changes. */
  card(w: number, h: number, pxw: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, parent: THREE.Object3D = this.scene) {
    const c = document.createElement('canvas'); c.width = pxw; c.height = Math.round(pxw * h / w)
    const g = c.getContext('2d')
    const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false }))
    parent.add(mesh)
    const redraw = () => { if (g) { g.save(); draw(g, c.width, c.height); g.restore(); tex.needsUpdate = true } }
    redraw()
    return { mesh, redraw }
  }

  /** A standing figure, read as a silhouette. Faces +z at yaw 0. */
  person(x: number, z: number, yaw = 0, s = 1) {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = yaw; p.scale.setScalar(s)
    const cloth = lambert(0x8a8a8a), skin = lambert(0xc8c8c8)
    for (const sx of [-1, 1]) this.box(0.17, 0.82, 0.2, sx * 0.12, 0.41, 0, this.mat.dark, false, p)
    this.cyl(0.2, 0.27, 0.72, 0, 1.16, 0, cloth, 8, p)
    for (const sx of [-1, 1]) this.cyl(0.06, 0.07, 0.7, sx * 0.3, 1.14, 0, cloth, 6, p).rotation.z = sx * 0.12
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin)
    head.position.y = 1.7; head.castShadow = true; p.add(head)
    this.cyl(0.19, 0.19, 0.08, 0, 1.8, 0, this.mat.metal, 10, p)
    this.box(0.16, 0.03, 0.16, 0, 1.78, 0.2, this.mat.metal, false, p)
    this.scene.add(p)
    this.collide(x, z, 0.7, 0.7)
    return p
  }

  /** Low-poly potted plant. */
  plant(x: number, z: number, s = 1) {
    this.cyl(0.32 * s, 0.24 * s, 0.6 * s, x, 0.3 * s, z, this.mat.mid, 10)
    const leaf = lambert(0x6c6c6c, { flatShading: true })
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18 * s, 1.1 * s, 4), leaf)
      const a = (i / 5) * Math.PI * 2
      cone.position.set(x + Math.cos(a) * 0.12 * s, 1.05 * s, z + Math.sin(a) * 0.12 * s)
      cone.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
      cone.castShadow = true
      this.scene.add(cone)
    }
    this.collide(x, z, 0.7 * s, 0.7 * s)
  }

  collide(x: number, z: number, w: number, d: number) {
    this.colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
  }

  /** Floor (tiled), ceiling and four walls. */
  room(b: Bounds, h: number, tiles: [number, number], opts: { openFront?: boolean; openBack?: boolean; openTop?: boolean } = {}) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lambert(0xffffff, { map: gridTexture(tiles) }))
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; this.scene.add(floor)
    if (!opts.openTop) this.box(w + 0.8, 0.3, d + 0.8, cx, h + 0.15, cz, this.mat.dark).receiveShadow = false
    this.box(0.4, h, d, b.x0 - 0.2, h / 2, cz, this.mat.wall)
    this.box(0.4, h, d, b.x1 + 0.2, h / 2, cz, this.mat.wall)
    if (!opts.openBack) this.box(w, h, 0.4, cx, h / 2, b.z0 - 0.2, this.mat.wall)
    if (!opts.openFront) this.box(w, h, 0.4, cx, h / 2, b.z1 + 0.2, this.mat.wall)
    // Skirting and a dado line give the walls scale.
    const trims: [number, number, number, number][] = [[b.x0 + 0.05, cz, 0.1, d], [b.x1 - 0.05, cz, 0.1, d]]
    if (!opts.openBack) trims.push([cx, b.z0 + 0.05, w, 0.1])
    for (const [x, z, ww, dd] of trims) {
      this.box(ww, 0.22, dd, x, 0.11, z, this.mat.dark)
      this.box(ww, 0.06, dd, x, 1.2, z, this.mat.mid)
    }
  }

  /** Unlit canvas sign: big title plus a small subtitle. */
  sign(text: string, sub: string, w = 3.6, parent: THREE.Object3D = this.scene) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160
    const g = c.getContext('2d')
    if (g) {
      // Stencilled plate: double border, stencil title, typed subtitle between rules.
      g.fillStyle = '#000'; g.fillRect(0, 0, 512, 160)
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, 502, 150)
      g.lineWidth = 2; g.strokeRect(14, 14, 484, 132)
      g.fillStyle = '#fff'; g.textAlign = 'center'
      let size = text.length > 9 ? 70 : 92
      do { g.font = `800 ${size}px "Big Shoulders Stencil", Impact, sans-serif`; size -= 4 } while (size > 24 && g.measureText(text.toUpperCase()).width > 470)
      g.fillText(text.toUpperCase(), 256, 98)
      g.fillRect(40, 112, 432, 2)
      g.font = '700 22px "Courier Prime", "Courier New", monospace'; g.fillText(sub.toUpperCase(), 256, 138)
    }
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 512), new THREE.MeshBasicMaterial({ map: t, fog: false }))
    parent.add(m)
    return m
  }

  /** Invisible box the crosshair can hit. */
  hitbox(w: number, h: number, d: number, target: Target, parent: THREE.Object3D = this.scene) {
    const m = new THREE.Mesh(boxGeo(w, h, d), this.mat.bright)
    m.visible = false
    m.userData.target = target
    parent.add(m)
    this.interact.push(m)
    return m
  }

  /** Turn shadows on for every lit (Lambert) mesh built so far, including ones made without the helpers. */
  shadowsOn() {
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && mesh.material instanceof THREE.MeshLambertMaterial) { mesh.castShadow = true; mesh.receiveShadow = true }
    })
  }

  removeInteract(o: THREE.Object3D) {
    const i = this.interact.indexOf(o)
    if (i >= 0) this.interact.splice(i, 1)
  }

  /**
   * Refresh shadow maps in turns instead of all of them every frame: a floor
   * has up to six, and each one redraws the whole room. Lights that are nearly
   * off are skipped. Call once per frame, before rendering.
   */
  shadowTurn(perFrame: number) {
    if (!this.shadowLights) {
      this.shadowLights = []
      this.scene.traverse((o) => { const l = o as THREE.SpotLight; if (l.isLight && l.castShadow) this.shadowLights?.push(l) })
      // First frame: every map has to exist.
      for (const l of this.shadowLights) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true }
      return
    }
    const ls = this.shadowLights
    for (let n = 0, tried = 0; n < perFrame && tried < ls.length; tried++) {
      const l = ls[this.turn = (this.turn + 1) % ls.length]
      if (l.intensity < 0.5) continue
      l.shadow.needsUpdate = true
      n++
    }
  }
  private shadowLights: THREE.SpotLight[] | null = null
  private turn = 0

  dispose() {
    this.scene.traverse((o) => {
      // Lights own their shadow maps; nothing else frees them.
      if ((o as THREE.Light).isLight) (o as THREE.Light).dispose()
      const m = o as THREE.Mesh
      // Cached boxes are shared between floors. Compare the object, not its size: a
      // one-off box can have the same dimensions as a cached one.
      if (m.geometry && geoCache.get(geoKey(m.geometry)) !== m.geometry) m.geometry.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mt of mats) {
        const map = (mt as THREE.MeshBasicMaterial).map
        if (map) map.dispose()
        mt.dispose()
      }
    })
  }
}

function geoKey(g: THREE.BufferGeometry) {
  const p = (g as THREE.BoxGeometry).parameters as { width?: number; height?: number; depth?: number } | undefined
  return p && p.width !== undefined ? `${p.width}|${p.height}|${p.depth}` : ''
}

function gridTexture([rx, rz]: [number, number]) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  if (g) {
    g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, 128, 128)
    g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 128, 4); g.fillRect(0, 0, 4, 128)
    g.fillStyle = '#6a6a6a'; g.fillRect(62, 62, 4, 4)
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, rz); t.anisotropy = 4
  return t
}

/** Downward-pointing guidance arrow. */
const markerGeo = new THREE.ConeGeometry(0.16, 0.34, 4).rotateX(Math.PI)
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
export function marker(scene: THREE.Object3D) {
  const m = new THREE.Mesh(markerGeo, markerMat)
  m.visible = false
  scene.add(m)
  return m
}

/** Pooled spark particles with gravity and a floor bounce. */
export class Sparks {
  private readonly max = 240
  private readonly list: { p: THREE.Vector3; v: THREE.Vector3; life: number }[] = []
  private readonly pos = new Float32Array(this.max * 3)
  private readonly geo = new THREE.BufferGeometry()

  constructor(scene: THREE.Object3D) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    const pts = new THREE.Points(this.geo, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false }))
    pts.frustumCulled = false
    scene.add(pts)
  }

  burst(at: THREE.Vector3, n: number, speed: number, up = 1.5) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        p: at.clone(),
        v: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * up * 0.6, (Math.random() - 0.5) * speed),
        life: 0.5 + Math.random() * 0.6,
      })
    }
    if (this.list.length > this.max) this.list.splice(0, this.list.length - this.max)
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i]
      s.life -= dt
      if (s.life <= 0) { this.list.splice(i, 1); continue }
      s.v.y -= 6 * dt
      s.p.addScaledVector(s.v, dt)
      if (s.p.y < 0.03) { s.p.y = 0.03; s.v.y *= -0.4; s.v.x *= 0.7; s.v.z *= 0.7 }
    }
    for (let i = 0; i < this.max; i++) {
      const s = this.list[i]
      if (s) { this.pos[i * 3] = s.p.x; this.pos[i * 3 + 1] = s.p.y; this.pos[i * 3 + 2] = s.p.z }
      else this.pos[i * 3 + 1] = -99
    }
    this.geo.attributes.position.needsUpdate = true
  }
}
