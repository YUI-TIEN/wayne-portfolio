import * as THREE from 'three'
import type { AABB, Bounds, Platform } from './kit'
import type { Input } from './input'

const EYE = 1.6
const CROUCH_EYE = 1.0
const RADIUS = 0.4
const JUMP_SPEED = 5.4
const GRAVITY = 15
const BASE_FOV = 68
const RUN_FOV = 75
const FAST_FOV = 88
/** A jump still counts this long after walking off an edge, or this long before landing. */
const GRACE = 0.12

export type Gait = 'still' | 'sneak' | 'walk' | 'run'

export class Player {
  readonly pos = new THREE.Vector3(0, EYE, 0)
  yaw = 0
  pitch = 0
  shake = 0
  /** Feet height, and the speed the body carries. */
  y = 0
  readonly vel = new THREE.Vector3()
  /** Being reeled towards this point (grapple). */
  zip: THREE.Vector3 | null = null
  /** Scales walking speed; floors use it for heavy loads. */
  load = 1
  gait: Gait = 'still'
  /** Downward speed of a landing, for the frame it happens. */
  landed = 0
  grounded = true
  private bob = 0
  private stepAcc = 0
  private eye = EYE
  private running = false
  private fov = BASE_FOV
  private coyote = 0
  private jumpWait = 0
  /** Recoil and landing dip, both springing back. */
  private recoil = 0
  private dip = 0
  private roll = 0
  private readonly fwd = new THREE.Vector3()
  private readonly right = new THREE.Vector3()
  private readonly camera: THREE.PerspectiveCamera
  private readonly reduceMotion: boolean

  constructor(camera: THREE.PerspectiveCamera, reduceMotion: boolean) {
    this.camera = camera
    this.reduceMotion = reduceMotion
    camera.rotation.order = 'YXZ'
  }

  place(x: number, z: number, yaw: number) {
    this.pos.set(x, EYE, z); this.yaw = yaw; this.pitch = -0.04; this.bob = 0
    this.y = 0; this.vel.set(0, 0, 0); this.zip = null; this.load = 1; this.eye = EYE; this.grounded = true
    this.recoil = this.dip = this.roll = 0
  }

  /** Kick the view up (throwing, being hit). */
  kick(v: number) { this.recoil = Math.max(-0.1, Math.min(0.2, this.recoil + v)) }

  /** Throw the body: the grapple letting go, or being knocked back. */
  launch(x: number, y: number, z: number) { this.vel.set(x, y, z); this.grounded = false; this.coyote = 0; this.y += 0.02 }

  private groundAt(platforms: Platform[]) {
    let top = 0
    const { x, z } = this.pos
    for (const p of platforms) {
      if (p.off || p.top <= top || p.top > this.y + 0.42) continue
      if (x > p.x0 - 0.22 && x < p.x1 + 0.22 && z > p.z0 - 0.22 && z < p.z1 + 0.22) top = p.top
    }
    return top
  }

  /** Returns true on a footstep or a landing. */
  update(dt: number, input: Input, bounds: Bounds, colliders: AABB[], platforms: Platform[]) {
    const look = input.takeLook()
    this.yaw -= look.x
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - look.y))
    const m = input.move()
    this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
    const push = Math.hypot(m.x, m.z), v = this.vel
    const speed = (m.crouch && this.grounded ? 2.2 : m.run ? 7.2 : 4.6) * this.load
    this.running = m.run && push > 0.1
    this.gait = push < 0.1 ? 'still' : m.crouch ? 'sneak' : this.running ? 'run' : 'walk'
    this.landed = 0
    let step = false

    if (this.zip) {
      // Reeled in: a strong pull with a little steering left.
      v.lerp(this.zip.clone().sub(this.camera.position).normalize().multiplyScalar(19), 1 - Math.exp(-7 * dt))
      v.addScaledVector(this.right, m.x * 9 * dt)
    } else {
      const wx = (this.fwd.x * m.z + this.right.x * m.x) * speed, wz = (this.fwd.z * m.z + this.right.z * m.x) * speed
      // On the ground speed follows the keys almost at once; in the air it is mostly kept.
      const k = this.grounded ? 1 - Math.exp(-18 * dt) : push > 0.1 ? 1 - Math.exp(-3.2 * dt) : 0
      v.x += (wx * (this.grounded ? 1 : 1.15) - v.x) * k
      v.z += (wz * (this.grounded ? 1 : 1.15) - v.z) * k
    }
    this.pos.x += v.x * dt; this.pos.z += v.z * dt
    this.collide(bounds, colliders)

    if (input.takeJump()) {
      this.jumpWait = GRACE
      if (this.zip) { this.zip = null; v.y = Math.max(v.y, 5); this.jumpWait = 0 }
    }
    this.jumpWait -= dt
    this.coyote = this.grounded ? GRACE : this.coyote - dt
    if (this.jumpWait > 0 && this.coyote > 0 && !this.zip) {
      v.y = m.crouch ? JUMP_SPEED * 0.75 : JUMP_SPEED
      this.jumpWait = this.coyote = 0; this.grounded = false
    }

    const floor = this.groundAt(platforms)
    if (this.zip) { this.y = Math.max(floor, this.y + v.y * dt); this.grounded = false }
    else if (!this.grounded || this.y > floor + 0.02) {
      // Falling is heavier than rising: jumps feel snappy instead of floaty.
      v.y = Math.max(-34, v.y - GRAVITY * (v.y < 0 ? 1.45 : 1) * dt)
      const next = this.y + v.y * dt
      if (next <= floor && v.y <= 0) {
        this.landed = -v.y; this.y = floor; v.y = 0; this.grounded = true; step = true
        this.dip = Math.min(0.5, this.landed * 0.028)
      } else { this.y = Math.max(0, next); this.grounded = false }
    } else { this.y = floor; v.y = 0; this.grounded = true }

    this.eye += ((m.crouch ? CROUCH_EYE : EYE) - this.eye) * Math.min(1, dt * 12)
    if (this.grounded && push > 0.1) {
      this.bob += dt * (this.running ? 12.5 : 9.5) * Math.min(1, this.load + 0.15)
      this.stepAcc += dt * speed
      if (this.stepAcc > 2.1) { this.stepAcc = 0; step = true }
    }
    this.roll += (-m.x * (this.grounded ? 0.008 : 0.03) - this.roll) * Math.min(1, dt * 8)
    return step
  }

  apply(dt: number) {
    const soft = this.reduceMotion ? 0 : 1
    this.recoil -= this.recoil * Math.min(1, dt * 11)
    this.dip -= this.dip * Math.min(1, dt * 9)
    this.camera.position.set(this.pos.x, this.eye + this.y + (Math.sin(this.bob) * 0.045 - this.dip) * soft, this.pos.z)
    // Speed widens the view a little; skipped under reduced motion.
    const targetFov = this.reduceMotion ? BASE_FOV : this.zip || this.vel.y < -16 ? FAST_FOV : this.running ? RUN_FOV : BASE_FOV
    if (Math.abs(targetFov - this.fov) > 0.01) {
      this.fov += (targetFov - this.fov) * Math.min(1, dt * 8)
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }
    this.camera.rotation.set(this.pitch + this.recoil * soft, this.yaw, (Math.sin(this.bob * 0.5) * 0.006 + this.roll) * soft)
    if (this.shake > 0) {
      this.shake -= dt
      const s = this.shake * 0.12 * soft
      this.camera.position.x += (Math.random() - 0.5) * s
      this.camera.position.y += (Math.random() - 0.5) * s
    }
  }

  private collide(b: Bounds, colliders: AABB[]) {
    const p = this.pos, v = this.vel
    const x = Math.max(b.x0 + RADIUS, Math.min(b.x1 - RADIUS, p.x)), z = Math.max(b.z0 + RADIUS, Math.min(b.z1 - RADIUS, p.z))
    if (x !== p.x) { p.x = x; v.x = 0 }
    if (z !== p.z) { p.z = z; v.z = 0 }
    for (const c of colliders) {
      if (c.y1 !== undefined && (this.y >= c.y1 || this.y + 1.6 <= (c.y0 ?? 0))) continue
      const cx = Math.max(c.x0, Math.min(c.x1, p.x)), cz = Math.max(c.z0, Math.min(c.z1, p.z))
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz)
      if (d < RADIUS) {
        if (d > 1e-4) { p.x = cx + (dx / d) * RADIUS; p.z = cz + (dz / d) * RADIUS }
        else p.z = c.z1 + RADIUS
      }
    }
  }
}
