import * as THREE from 'three'
import type { Game } from '../game'

// Picking things up, carrying one at a time, putting them somewhere.

export interface Item {
  id: string
  obj: THREE.Object3D
  /** What the hand card shows. */
  text: string
  home: THREE.Vector3
  homeRot: THREE.Euler
  hit: THREE.Mesh
}

interface Flight {
  obj: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3
  q0: THREE.Quaternion; q1: THREE.Quaternion; s0: number; s1: number; t: number; dur: number; arc: number; done?: () => void
}

interface CarryOpts { head: string; hint: string; scale?: number; pos?: THREE.Vector3 }

export class Carry {
  held: Item | null = null
  private readonly g: Game
  private readonly opts: Required<CarryOpts>
  private readonly flights: Flight[] = []
  /** Floors can refuse a pick-up (wrong phase) by returning false. */
  canPick: (it: Item) => boolean = () => true
  onPick: (it: Item) => void = () => {}

  constructor(g: Game, opts: CarryOpts) {
    this.g = g
    this.opts = { scale: 0.45, pos: new THREE.Vector3(0.42, -0.34, -1.05), ...opts }
  }

  /** Register an object already placed in the scene. `size` is its crosshair box, `lift` raises that box. */
  add(id: string, obj: THREE.Object3D, text: string, size: [number, number, number], label: string, lift = 0): Item {
    const it: Item = { id, obj, text, home: obj.position.clone(), homeRot: obj.rotation.clone(), hit: undefined as unknown as THREE.Mesh }
    it.hit = this.g.kit.hitbox(size[0], size[1], size[2], {
      label: () => this.held ? this.g.t.handsFull : `[${this.g.verb}] ${label}`,
      peek: () => text,
      use: () => this.pick(it),
    }, obj)
    it.hit.position.y = lift
    return it
  }

  private pick(it: Item) {
    const { g } = this
    if (this.held) { g.ui.toast(g.t.handsFull, g.t.handsFullPut, 'bad'); return }
    if (!this.canPick(it)) return
    g.kit.removeInteract(it.hit)
    g.camera.attach(it.obj)
    it.obj.position.copy(this.opts.pos); it.obj.rotation.set(0, -0.3, 0); it.obj.scale.setScalar(this.opts.scale)
    this.held = it
    g.ui.hand(it.text, this.opts.head, this.opts.hint)
    g.sfx.pick()
    this.onPick(it)
  }

  /** Fly the held item to a world position and leave it there. */
  put(to: THREE.Vector3, rot = new THREE.Euler(), scale = 1, done?: () => void) {
    const it = this.held
    if (!it) return null
    this.held = null
    this.g.ui.hand(null)
    this.g.kit.scene.attach(it.obj)
    this.fly(it.obj, to, rot, scale, done)
    return it
  }

  /** Bring back something already put down, so it can be picked up again. */
  recall(it: Item) { this.fly(it.obj, it.home, it.homeRot, 1, () => this.offer(it)) }

  private offer(it: Item) { if (!this.g.kit.interact.includes(it.hit)) this.g.kit.interact.push(it.hit) }

  /** Longer throws hang in the air longer and higher. */
  private fly(obj: THREE.Object3D, to: THREE.Vector3, rot: THREE.Euler, scale: number, done?: () => void) {
    const d = obj.position.distanceTo(to)
    this.flights.push({
      obj, from: obj.position.clone(), to: to.clone(),
      q0: obj.quaternion.clone(), q1: new THREE.Quaternion().setFromEuler(rot),
      s0: obj.scale.x, s1: scale, t: 0, dur: 0.28 + d * 0.035, arc: 0.12 + d * 0.11, done,
    })
  }

  /** Send the held item back where it came from, so it can be tried again. */
  giveBack() {
    const it = this.held
    if (!it) return
    this.put(it.home, it.homeRot, 1, () => this.offer(it))
  }

  update(dt: number) {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i]
      f.t = Math.min(1, f.t + dt / f.dur)
      const e = f.t * f.t * (3 - 2 * f.t)
      f.obj.position.lerpVectors(f.from, f.to, e)
      f.obj.position.y += Math.sin(e * Math.PI) * f.arc
      f.obj.quaternion.slerpQuaternions(f.q0, f.q1, e)
      f.obj.scale.setScalar(f.s0 + (f.s1 - f.s0) * e)
      if (f.t >= 1) { this.flights.splice(i, 1); f.done?.() }
    }
  }
}
