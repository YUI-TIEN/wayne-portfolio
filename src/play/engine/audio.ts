// Every sound is synthesized on the fly; there are no audio files. Off by default.

type Wave = OscillatorType

let shared: AudioContext | null = null
let paused = false
/** Silence everything while the page is hidden, and pick up where it left off. */
export function pauseAudio(on: boolean) {
  paused = on
  if (!shared) return
  void (on ? shared.suspend() : shared.resume())
}
/** One AudioContext for effects and music. Created lazily (browsers need a gesture first). */
export function audioCtx(): AudioContext | null {
  try {
    shared = shared ?? new AudioContext()
    if (shared.state === 'suspended' && !paused) void shared.resume()
    return shared
  } catch {
    return null
  }
}

export class Sfx {
  on = false
  /** Where the player stands and looks, for sounds that have a place. */
  readonly ear = { x: 0, y: 0, z: 0, yaw: 0 }
  private pan = 0
  private near = 1
  private hiss: AudioBuffer | null = null

  /** Play what `fn` plays as if it came from `p`: quieter far away, left or right by direction. */
  from(p: { x: number; y?: number; z: number }, fn: () => void, reach = 16) {
    const dx = p.x - this.ear.x, dz = p.z - this.ear.z, d = Math.hypot(dx, dz, (p.y ?? this.ear.y) - this.ear.y)
    const near = 1 - d / reach
    if (near <= 0) return
    this.near = near * near
    this.pan = d < 0.5 ? 0 : Math.max(-1, Math.min(1, (dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / d))
    fn()
    this.near = 1; this.pan = 0
  }

  private out(ctx: AudioContext, node: AudioNode) {
    if (!this.pan) { node.connect(ctx.destination); return }
    const p = ctx.createStereoPanner()
    p.pan.value = this.pan * 0.85
    node.connect(p).connect(ctx.destination)
  }

  /** Filtered noise: impacts, air, steam. */
  private noise(dur: number, vol: number, f0: number, f1 = f0, q = 0.8, type: BiquadFilterType = 'bandpass') {
    if (!this.on) return
    const ctx = audioCtx()
    if (!ctx) return
    try {
      if (!this.hiss) {
        this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const d = this.hiss.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      const t0 = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
      s.buffer = this.hiss; s.loop = true
      f.type = type; f.Q.value = q
      f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur)
      g.gain.setValueAtTime(Math.max(0.0002, vol * this.near), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      s.connect(f).connect(g); this.out(ctx, g)
      s.start(t0, Math.random() * 0.8); s.stop(t0 + dur + 0.02)
    } catch { /* audio unavailable */ }
  }

  private tone(f: number, dur: number, type: Wave = 'square', vol = 0.05, slide = 0, delay = 0) {
    if (!this.on) return
    const ctx = audioCtx()
    if (!ctx) return
    try {
      const t0 = ctx.currentTime + delay
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(f, t0)
      if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t0 + dur)
      g.gain.setValueAtTime(Math.max(0.0002, vol * this.near), t0)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      o.connect(g); this.out(ctx, g)
      o.start(t0); o.stop(t0 + dur + 0.02)
    } catch { /* audio unavailable */ }
  }

  pick() { this.tone(520, 0.06); this.tone(780, 0.08, 'square', 0.05, 0, 0.06) }
  /** Rises a semitone with every correct move in a row. */
  ok(chain = 1) { const k = Math.pow(2, Math.min(chain - 1, 12) / 12); [523, 659, 784, 1046].forEach((f, i) => this.tone(f * k, 0.1, 'square', 0.045, 0, i * 0.07)) }
  block() { this.tone(196, 0.12, 'square', 0.06); this.tone(147, 0.25, 'square', 0.06, 0, 0.1) }
  bad() { this.tone(140, 0.35, 'sawtooth', 0.07, -80) }
  /** Sheet metal torn off its bolts. */
  rip() { this.noise(0.2, 0.3, 3200, 700, 1.2); this.tone(190, 0.12, 'sawtooth', 0.07, 260); this.tone(95, 0.09, 'square', 0.08, -30) }
  caught() { this.tone(150, 0.07, 'square', 0.09, -60); this.noise(0.05, 0.14, 1800) }
  fling() { this.noise(0.22, 0.22, 500, 2600, 1.4); this.tone(120, 0.1, 'triangle', 0.14, -50) }
  clang() { this.tone(820 + Math.random() * 160, 0.16, 'triangle', 0.06, -120); this.noise(0.05, 0.12, 2600) }
  /** A hollow thing bursting. `n` is how many this throw has broken so far. */
  smash(n = 1) { const k = Math.pow(1.1225, Math.min(n - 1, 10)); this.noise(0.38, 0.42, 1500, 180, 0.6); this.tone(88, 0.28, 'sine', 0.4, -46); this.tone(300 * k, 0.14, 'square', 0.06, 180 * k, 0.02) }
  stomp() { this.tone(58, 0.11, 'sine', 0.2, -20); this.noise(0.05, 0.05, 300) }
  zip() { this.noise(0.5, 0.2, 700, 3000, 2); this.tone(220, 0.3, 'sawtooth', 0.04, 500) }
  thud(v = 1) { this.tone(70, 0.2, 'sine', 0.28 * v, -35); this.noise(0.12, 0.2 * v, 400, 120, 0.7) }
  creak() { this.tone(210 + Math.random() * 60, 0.6, 'sawtooth', 0.02, -70); this.tone(330, 0.4, 'triangle', 0.02, -90, 0.2) }
  growl() { this.tone(62, 0.7, 'sawtooth', 0.11, -18); this.tone(67, 0.7, 'sawtooth', 0.09, -22); this.noise(0.6, 0.1, 240, 120, 1) }
  scream() { this.noise(0.7, 0.4, 900, 2600, 3); this.tone(440, 0.6, 'sawtooth', 0.12, 380); this.tone(466, 0.6, 'sawtooth', 0.12, 300) }
  drip() { this.tone(1300 + Math.random() * 500, 0.05, 'sine', 0.05, 500) }
  thunder() { this.noise(2.4, 0.5, 180, 50, 0.4, 'lowpass'); this.tone(45, 1.4, 'sine', 0.2, -15) }
  wind(v = 1) { this.noise(2.6, 0.16 * v, 260, 620, 0.7); this.noise(1.9, 0.1 * v, 900, 400, 2) }
  rain(v = 1) { this.noise(2.2, 0.09 * v, 2600, 2300, 0.4); this.noise(2.2, 0.06 * v, 700, 600, 0.5) }
  hum() { this.tone(50, 2.4, 'triangle', 0.16); this.tone(100, 2.4, 'sawtooth', 0.02) }
  /** Somebody very sure, talking fast in the next room. */
  mutter() { for (let i = 0; i < 4; i++) this.tone(170 + Math.random() * 150, 0.06, 'sawtooth', 0.05, 30 - Math.random() * 60, i * 0.075) }
  tick() { this.tone(1500, 0.02, 'square', 0.03) }
  glass() { for (let i = 0; i < 5; i++) this.tone(1700 + Math.random() * 2200, 0.12, 'triangle', 0.04, -200, i * 0.03) }
  toss() { this.tone(300, 0.16, 'triangle', 0.07, 420) }
  alarm() { [0, 0.18, 0.36].forEach((d) => this.tone(880, 0.1, 'square', 0.05, -180, d)) }
  /** Rubber stamp: a dull body, a slap on top, the desk answering. */
  stamp() { this.tone(120, 0.22, 'sine', 0.3, -75); this.tone(230, 0.05, 'square', 0.08, -120); this.tone(62, 0.3, 'triangle', 0.16, -20, 0.03) }
  step2() { this.tone(330, 0.07, 'square', 0.04); this.tone(495, 0.12, 'square', 0.04, 0, 0.08) }
  shutter() { this.tone(2400, 0.02, 'square', 0.04); this.tone(1100, 0.05, 'square', 0.04, -400, 0.05) }
  step() { this.tone(70 + Math.random() * 20, 0.035, 'triangle', 0.04) }
  ach() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.09, 'triangle', 0.05, 0, i * 0.08)) }
  radio() { this.tone(1400, 0.03, 'square', 0.025); this.tone(900, 0.04, 'square', 0.02, 0, 0.04) }
  lift() { this.tone(110, 0.9, 'triangle', 0.05, 60) }
  ui() { this.tone(660, 0.04, 'square', 0.03) }
}
