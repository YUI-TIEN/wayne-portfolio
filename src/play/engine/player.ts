import * as THREE from 'three'
import type { AABB, Bounds } from './kit'
import type { Input } from './input'

const EYE = 1.6
const CROUCH_EYE = 1.0
const RADIUS = 0.4
const JUMP_SPEED = 4.8
const GRAVITY = 14
const BASE_FOV = 68
const RUN_FOV = 75

export class Player {
  readonly pos = new THREE.Vector3(0, EYE, 0)
  yaw = 0
  pitch = 0
  shake = 0
  private bob = 0
  private stepAcc = 0
  /** Height above the floor (jumping) and its vertical speed. */
  private air = 0
  private vy = 0
  private eye = EYE
  private running = false
  private fov = BASE_FOV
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
    this.air = 0; this.vy = 0; this.eye = EYE
  }

  /** Returns true on a footstep or a landing. */
  update(dt: number, input: Input, bounds: Bounds, colliders: AABB[]) {
    const look = input.takeLook()
    this.yaw -= look.x
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - look.y))
    const m = input.move()
    this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
    const grounded = this.air <= 0
    const speed = m.crouch && grounded ? 2.2 : m.run ? 7.2 : 4.4
    this.running = m.run && Math.hypot(m.x, m.z) > 0.1
    this.pos.addScaledVector(this.fwd, m.z * speed * dt).addScaledVector(this.right, m.x * speed * dt)
    this.collide(bounds, colliders)
    let step = false

    // Jump (Space) and crouch (hold Shift)
    if (input.takeJump() && grounded) this.vy = m.crouch ? JUMP_SPEED * 0.75 : JUMP_SPEED
    if (this.vy !== 0 || this.air > 0) {
      this.vy -= GRAVITY * dt
      this.air += this.vy * dt
      if (this.air <= 0) { this.air = 0; this.vy = 0; step = true }
    }
    const targetEye = m.crouch ? CROUCH_EYE : EYE
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 12)

    if (grounded && Math.hypot(m.x, m.z) > 0.1) {
      this.bob += dt * (this.running ? 12.5 : 9.5)
      this.stepAcc += dt * speed
      if (this.stepAcc > 2.1) { this.stepAcc = 0; step = true }
    }
    return step
  }

  apply(dt: number) {
    const bobY = this.reduceMotion ? 0 : Math.sin(this.bob) * 0.045
    this.camera.position.set(this.pos.x, this.eye + this.air + bobY, this.pos.z)
    // Sprint widens the view a little; skipped under reduced motion.
    const targetFov = this.running && !this.reduceMotion ? RUN_FOV : BASE_FOV
    if (Math.abs(targetFov - this.fov) > 0.01) {
      this.fov += (targetFov - this.fov) * Math.min(1, dt * 8)
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }
    this.camera.rotation.set(this.pitch, this.yaw, this.reduceMotion ? 0 : Math.sin(this.bob * 0.5) * 0.006)
    if (this.shake > 0) {
      this.shake -= dt
      if (!this.reduceMotion) {
        const s = this.shake * 0.12
        this.camera.position.x += (Math.random() - 0.5) * s
        this.camera.position.y += (Math.random() - 0.5) * s
      }
    }
  }

  private collide(b: Bounds, colliders: AABB[]) {
    const p = this.pos
    p.x = Math.max(b.x0 + RADIUS, Math.min(b.x1 - RADIUS, p.x))
    p.z = Math.max(b.z0 + RADIUS, Math.min(b.z1 - RADIUS, p.z))
    for (const c of colliders) {
      const cx = Math.max(c.x0, Math.min(c.x1, p.x)), cz = Math.max(c.z0, Math.min(c.z1, p.z))
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz)
      if (d < RADIUS) {
        if (d > 1e-4) { p.x = cx + (dx / d) * RADIUS; p.z = cz + (dz / d) * RADIUS }
        else p.z = c.z1 + RADIUS
      }
    }
  }
}
