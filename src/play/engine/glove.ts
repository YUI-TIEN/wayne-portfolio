import * as THREE from 'three'
import type { Game } from '../game'
import { lambert } from './kit'

// The magnet glove: one button. Empty hand pulls, full hand throws. Action
// floors share it; each decides what can be pulled and what a throw hits.

export interface Thing {
  obj: THREE.Object3D
  kind: string
  /** Shown on the hand card while held. */
  text?: string
  /** Size in the hand. */
  grip?: number
  data?: unknown
}

export interface Shot {
  thing: Thing
  p: THREE.Vector3
  v: THREE.Vector3
  spin: THREE.Vector3
  /** Whatever it already went through. */
  hit: Set<unknown>
  t: number
  /** Multiplier on gravity; 0 flies straight. */
  g: number
  /** Resting on the floor. */
  still: boolean
}

/** `r`: how far, in metres, the crosshair may miss by. */
export interface Aimed { pos: THREE.Vector3; r: number }

const HAND = new THREE.Vector3(0.4, -0.3, -0.95)
const UP = new THREE.Vector3(0, 1, 0)

export class Glove {
  held: Thing | null = null
  /** Everything thrown, in the air or lying around. */
  readonly shots: Shot[] = []
  /** Called for every small step of a flight. 'gone' removes it, 'bounce' turns it back, 'stop' lets it drop. */
  onFly: (s: Shot, dt: number) => 'stop' | 'gone' | 'bounce' | void = () => {}
  onRest: (s: Shot) => void = () => {}
  /** Walls for things in flight. */
  box = { x0: -50, x1: 50, z0: -50, z1: 50, y1: 50 }
  handHead = ''
  handHint = ''
  private readonly g: Game
  private readonly arm = new THREE.Group()
  private readonly beam: THREE.Mesh
  private arriving: { thing: Thing; from: THREE.Vector3; q: THREE.Quaternion; s: number; t: number; dur: number; done?: () => void } | null = null
  private readonly prongs: THREE.Mesh[] = []
  private punch = 0
  private beamT = 0
  private readonly beamTo = new THREE.Vector3()

  constructor(g: Game) {
    this.g = g
    const metal = lambert(0x5c5c5c), dark = lambert(0x1e1e1e), tip = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mt: THREE.Material) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt)
      b.position.set(x, y, z); this.arm.add(b)
      return b
    }
    box(0.15, 0.13, 0.5, 0, -0.06, 0.28, dark)
    box(0.2, 0.17, 0.16, 0, -0.05, 0.02, metal)
    for (const s of [-1, 1]) { this.prongs.push(box(0.05, 0.07, 0.24, s * 0.1, 0, -0.14, metal)); box(0.055, 0.075, 0.06, s * 0.1, 0, -0.28, tip) }
    this.arm.position.copy(HAND).add(new THREE.Vector3(0.02, -0.06, 0.28)); this.arm.rotation.set(0.12, 0.16, 0); this.arm.scale.setScalar(0.72)
    g.camera.add(this.arm)
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }))
    this.beam.visible = false; this.beam.frustumCulled = false
    g.kit.scene.add(this.beam)
  }

  get busy() { return !!this.arriving }

  /** Closest of these to the crosshair: forgiving in metres near by, in degrees far away. */
  best<T>(list: readonly T[], at: (x: T) => Aimed | null, far = 18): T | null {
    const cam = this.g.camera, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)
    let best: T | null = null, score = 1
    for (const x of list) {
      const a = at(x)
      if (!a) continue
      const to = a.pos.clone().sub(cam.position), d = to.length()
      if (d > far || d < 0.2) continue
      const s = to.angleTo(dir) / Math.max(0.045, Math.atan(a.r / d))
      if (s < score) { score = s; best = x }
    }
    return best
  }

  /** Reel something in. It is in the hand (and usable) a blink later. */
  pull(thing: Thing, done?: () => void) {
    const { g } = this, o = thing.obj
    const i = this.shots.findIndex((s) => s.thing === thing)
    if (i >= 0) this.shots.splice(i, 1)
    g.kit.scene.attach(o)
    this.beamTo.copy(o.position); this.beamT = 0.14
    const dur = 0.1 + Math.min(0.16, o.position.distanceTo(g.camera.position) * 0.011)
    g.camera.attach(o)
    this.held = thing
    this.arriving = { thing, from: o.position.clone(), q: o.quaternion.clone(), s: o.scale.x, t: 0, dur, done }
    this.punch = -0.5
    g.player.kick(-0.012)
    if (thing.text) g.ui.hand(thing.text, this.handHead, this.handHint)
  }

  /** Let go without throwing. */
  drop(): Thing | null {
    const t = this.held
    if (!t) return null
    this.held = null; this.arriving = null
    this.g.kit.scene.attach(t.obj)
    this.g.ui.hand(null)
    return t
  }

  /** Throw what is held at `at`, or straight ahead. */
  fling(speed = 27, at: THREE.Vector3 | null = null, gravity = 0.12): Shot | null {
    const { g } = this, t = this.drop()
    if (!t) return null
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion)
    const p = g.camera.position.clone().addScaledVector(dir, 0.6)
    p.y -= 0.12
    const v = (at ? at.clone().sub(p).normalize() : dir).multiplyScalar(speed)
    if (at) v.y += 7.5 * gravity * (at.distanceTo(p) / speed)
    t.obj.position.copy(p); t.obj.scale.setScalar(1); t.obj.rotation.set(0, g.player.yaw, 0)
    const s: Shot = { thing: t, p, v, spin: new THREE.Vector3(0, 0, 17), hit: new Set(), t: 0, g: gravity, still: false }
    this.shots.push(s)
    this.punch = 1
    g.player.kick(0.035); g.sfx.fling()
    return s
  }

  /** Put something in flight that did not come from the hand. */
  spit(thing: Thing, p: THREE.Vector3, v: THREE.Vector3, gravity = 1): Shot {
    this.g.kit.scene.attach(thing.obj)
    thing.obj.position.copy(p)
    const s: Shot = { thing, p: p.clone(), v: v.clone(), spin: new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, 2), hit: new Set(), t: 0, g: gravity, still: false }
    this.shots.push(s)
    return s
  }

  remove(s: Shot) {
    const i = this.shots.indexOf(s)
    if (i >= 0) this.shots.splice(i, 1)
    s.thing.obj.removeFromParent()
  }

  clear() {
    this.drop()?.obj.removeFromParent()
    for (const s of [...this.shots]) this.remove(s)
  }

  update(dt: number) {
    const a = this.arriving
    if (a) {
      a.t = Math.min(1, a.t + dt / a.dur)
      const e = a.t * a.t, o = a.thing.obj
      o.position.lerpVectors(a.from, HAND, e)
      o.quaternion.slerpQuaternions(a.q, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, -0.35, 0)), e)
      o.scale.setScalar(a.s + ((a.thing.grip ?? 0.45) - a.s) * e)
      if (a.t >= 1) { this.arriving = null; this.punch = -0.8; this.g.player.kick(0.02); this.g.sfx.caught(); a.done?.() }
    }
    this.punch -= this.punch * Math.min(1, dt * 12)
    this.arm.position.z = HAND.z + 0.28 - this.punch * 0.22
    this.prongs.forEach((p, i) => { p.rotation.y = (i ? -1 : 1) * (this.held ? 0.22 : 0.02) })
    this.beamT -= dt
    this.beam.visible = this.beamT > 0
    if (this.beam.visible) this.stretch(this.beam, this.beamTo)
    for (const s of [...this.shots]) if (!s.still) this.fly(s, dt)
  }

  private fly(s: Shot, dt: number) {
    const b = this.box
    s.t += dt
    const n = Math.max(1, Math.ceil(s.v.length() * dt / 0.3)), h = dt / n
    for (let i = 0; i < n; i++) {
      s.v.y -= 15 * s.g * h
      s.p.addScaledVector(s.v, h)
      const r = this.onFly(s, h)
      if (r === 'gone') { this.remove(s); return }
      if (!this.shots.includes(s)) return
      if (r === 'bounce') { s.v.multiplyScalar(-0.28); s.v.y = 3.2; s.g = 1 }
      if (r === 'stop') { s.v.set(0, 0, 0); s.g = 1 }
      if (s.p.x < b.x0 || s.p.x > b.x1) { s.p.x = Math.max(b.x0, Math.min(b.x1, s.p.x)); s.v.x *= -0.35; s.g = 1; this.clang(s) }
      if (s.p.z < b.z0 || s.p.z > b.z1) { s.p.z = Math.max(b.z0, Math.min(b.z1, s.p.z)); s.v.z *= -0.35; s.g = 1; this.clang(s) }
      if (s.p.y > b.y1) { s.p.y = b.y1; s.v.y *= -0.3 }
      if (s.p.y < 0.12) {
        s.p.y = 0.12
        const hard = Math.abs(s.v.y) > 1.4
        if (hard) this.clang(s)
        s.g = 1; s.v.y = hard ? -s.v.y * 0.35 : 0; s.v.x *= 0.62; s.v.z *= 0.62; s.spin.multiplyScalar(0.5)
        if (s.v.length() < 0.6) { s.still = true; this.onRest(s); break }
      }
    }
    const o = s.thing.obj
    o.position.copy(s.p)
    o.rotation.x += s.spin.x * dt; o.rotation.y += s.spin.y * dt; o.rotation.z += s.spin.z * dt
  }

  private clang(s: Shot) { if (s.v.length() > 3) this.g.sfx.from(s.p, () => this.g.sfx.clang()) }

  /** Lay a thin unit cylinder from the glove to a world point. */
  stretch(m: THREE.Object3D, to: THREE.Vector3) {
    const from = this.g.camera.localToWorld(new THREE.Vector3(0.36, -0.3, -0.9)), d = from.distanceTo(to)
    m.position.copy(from).lerp(to, 0.5); m.scale.set(1, d, 1)
    m.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize())
  }
}

/** Pieces of something that just broke: they fly, bounce, and shrink away. */
export class Debris {
  private readonly list: { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number; s: number }[] = []
  private readonly scene: THREE.Object3D
  constructor(scene: THREE.Object3D) { this.scene = scene }

  /** Take every child of `grp` apart and blow it along `dir`. */
  shatter(grp: THREE.Object3D, dir: THREE.Vector3, force = 6) {
    grp.updateMatrixWorld(true)
    for (const o of [...grp.children]) {
      if (!o.visible) continue
      this.scene.attach(o)
      const v = dir.clone().multiplyScalar(force * (0.4 + Math.random() * 0.8))
      v.x += (Math.random() - 0.5) * force; v.y += 1.5 + Math.random() * force * 0.7; v.z += (Math.random() - 0.5) * force
      const r = () => Math.random() * 12 - 6
      this.list.push({ o, v, w: new THREE.Vector3(r(), r(), r()), t: 1.6 + Math.random() * 0.8, s: o.scale.x })
    }
    grp.removeFromParent()
    while (this.list.length > 160) this.list.shift()?.o.removeFromParent()
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i]
      d.t -= dt
      if (d.t <= 0) { d.o.removeFromParent(); this.list.splice(i, 1); continue }
      d.v.y -= 15 * dt
      d.o.position.addScaledVector(d.v, dt)
      if (d.o.position.y < 0.08) { d.o.position.y = 0.08; d.v.y *= -0.32; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.5) }
      d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt
      if (d.t < 0.35) d.o.scale.setScalar(Math.max(0.01, d.s * d.t / 0.35))
    }
  }
}
