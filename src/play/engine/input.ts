// Keyboard + mouse (pointer lock, with drag-to-look fallback) and touch
// (left joystick, drag anywhere else to look, a Use button).

export interface InputHooks {
  use: () => void
  menu: () => void
  /** Any key pressed while playing (floors use digits as shortcuts). */
  key: (code: string) => void
  /** Pointer lock was released by the browser (Esc) while playing. */
  unlocked: () => void
}

export class Input {
  readonly isTouch = matchMedia('(pointer: coarse)').matches
  readonly keys: Record<string, boolean> = {}
  stick = { x: 0, y: 0 }
  active = false
  private jumpQueued = false
  /** Ctrl toggles crouch rather than holding it: Ctrl+W would close the tab, and pages cannot block that. */
  crouchToggle = false
  private lookX = 0
  private lookY = 0
  private locked = false
  private lockFailed = false
  private lockRefusals = 0
  private drag: { x: number; y: number; moved: number } | null = null
  private readonly canvas: HTMLCanvasElement
  private readonly hooks: InputHooks

  constructor(canvas: HTMLCanvasElement, hooks: InputHooks) {
    this.canvas = canvas
    this.hooks = hooks
    this.bindKeys()
    if (this.isTouch) this.bindTouch()
    else this.bindMouse()
  }

  /** Look delta in radians since the last call. */
  takeLook() {
    const r = { x: this.lookX, y: this.lookY }
    this.lookX = 0; this.lookY = 0
    return r
  }

  move() {
    const k = this.keys
    let x = 0, z = 0
    if (k.KeyW || k.ArrowUp) z += 1
    if (k.KeyS || k.ArrowDown) z -= 1
    if (k.KeyD || k.ArrowRight) x += 1
    if (k.KeyA || k.ArrowLeft) x -= 1
    x += this.stick.x; z -= this.stick.y
    const l = Math.hypot(x, z)
    if (l > 1) { x /= l; z /= l }
    const run = !!(k.ShiftLeft || k.ShiftRight) && z > 0
    if (run) this.crouchToggle = false
    return { x, z, run, crouch: !run && (this.crouchToggle || !!k.KeyC) }
  }

  /** True once per Space press. */
  takeJump() {
    const j = this.jumpQueued
    this.jumpQueued = false
    return j
  }

  /**
   * Ask for pointer lock. Browsers refuse it without a fresh click (Esc is not
   * a user gesture), so a refusal is usually temporary: the next click on the
   * canvas retries. Only repeated refusals switch to drag-to-look for good.
   */
  lock() {
    if (this.lockFailed || !this.canvas.requestPointerLock) { this.lockFailed = true; return }
    // Without a fresh gesture (e.g. a menu closed with Esc) the request is bound
    // to be refused; skip it and let the "click the view" hint do the asking.
    const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation
    if (ua && !ua.isActive) return
    try {
      const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined
      // Refusals are counted once, in the pointerlockerror listener.
      if (r && typeof r.catch === 'function') r.catch(() => {})
    } catch { /* counted by pointerlockerror */ }
  }

  /** True when the player has to click the view to get mouse-look back. */
  get needsClick() { return !this.isTouch && !this.lockFailed && !this.locked }

  unlock() {
    if (document.pointerLockElement) document.exitPointerLock()
  }

  private look(dx: number, dy: number, s: number) {
    this.lookX += dx * s; this.lookY += dy * s
  }

  private bindKeys() {
    addEventListener('keydown', (e) => {
      this.keys[e.code] = true
      if (!this.active) return
      if (e.code === 'KeyE' && !e.repeat) this.hooks.use()
      if (!e.repeat) this.hooks.key(e.code)
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.jumpQueued = true }
      if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && !e.repeat) { e.preventDefault(); this.crouchToggle = !this.crouchToggle }
      // With pointer lock the browser eats Esc and fires pointerlockchange instead.
      if ((e.code === 'Escape' || e.code === 'KeyM') && !e.repeat && !this.locked) this.hooks.menu()
    })
    addEventListener('keyup', (e) => { this.keys[e.code] = false })
    addEventListener('blur', () => { for (const k of Object.keys(this.keys)) this.keys[k] = false })
  }

  private bindMouse() {
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas
      if (this.locked) this.lockRefusals = 0
      if (!this.locked && this.active) this.hooks.unlocked()
    })
    document.addEventListener('pointerlockerror', () => { if (++this.lockRefusals >= 3) this.lockFailed = true })
    document.addEventListener('mousemove', (e) => {
      if (!this.active) return
      if (this.locked) this.look(e.movementX, e.movementY, 0.0022)
      else if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y
        this.look(dx, dy, 0.005)
        this.drag.moved += Math.abs(dx) + Math.abs(dy)
        this.drag.x = e.clientX; this.drag.y = e.clientY
      }
    })
    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.active) return
      if (this.locked) { this.hooks.use(); return }
      // First click after a menu only re-grabs the mouse; it must not also "use" something.
      if (!this.lockFailed) { this.lock(); return }
      this.drag = { x: e.clientX, y: e.clientY, moved: 0 }
    })
    document.addEventListener('mouseup', () => {
      if (this.drag && this.drag.moved < 6 && this.lockFailed && this.active) this.hooks.use()
      this.drag = null
    })
  }

  private bindTouch() {
    const stick = document.getElementById('stick') as HTMLElement
    const knob = document.getElementById('knob') as HTMLElement
    const act = document.getElementById('act') as HTMLElement
    let stickId: number | null = null, lookId: number | null = null, lx = 0, ly = 0
    const moveStick = (t: Touch) => {
      const r = stick.getBoundingClientRect()
      let x = (t.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (t.clientY - (r.top + r.height / 2)) / (r.height / 2)
      const l = Math.hypot(x, y)
      if (l > 1) { x /= l; y /= l }
      this.stick = { x, y }
      knob.style.transform = `translate(${x * 37}px, ${y * 37}px)`
    }
    stick.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; stickId = t.identifier; moveStick(t) }, { passive: false })
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.active) return
      const t = e.changedTouches[0]; lookId = t.identifier; lx = t.clientX; ly = t.clientY
    }, { passive: true })
    addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === stickId) moveStick(t)
        else if (t.identifier === lookId) { this.look(t.clientX - lx, t.clientY - ly, 0.006); lx = t.clientX; ly = t.clientY }
      }
    }, { passive: true })
    addEventListener('touchend', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === stickId) { stickId = null; this.stick = { x: 0, y: 0 }; knob.style.transform = '' }
        if (t.identifier === lookId) lookId = null
      }
    })
    act.addEventListener('touchstart', (e) => { e.preventDefault(); if (this.active) this.hooks.use() }, { passive: false })
  }
}
