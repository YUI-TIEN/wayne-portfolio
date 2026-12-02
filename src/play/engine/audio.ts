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
      g.gain.setValueAtTime(vol, t0)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      o.connect(g).connect(ctx.destination)
      o.start(t0); o.stop(t0 + dur + 0.02)
    } catch { /* audio unavailable */ }
  }

  pick() { this.tone(520, 0.06); this.tone(780, 0.08, 'square', 0.05, 0, 0.06) }
  /** Rises a semitone with every correct move in a row. */
  ok(chain = 1) { const k = Math.pow(2, Math.min(chain - 1, 12) / 12); [523, 659, 784, 1046].forEach((f, i) => this.tone(f * k, 0.1, 'square', 0.045, 0, i * 0.07)) }
  block() { this.tone(196, 0.12, 'square', 0.06); this.tone(147, 0.25, 'square', 0.06, 0, 0.1) }
  bad() { this.tone(140, 0.35, 'sawtooth', 0.07, -80) }
  /** Rubber stamp: a dull body, a slap on top, the desk answering. */
  toss() { this.tone(300, 0.16, 'triangle', 0.07, 420) }
  alarm() { [0, 0.18, 0.36].forEach((d) => this.tone(880, 0.1, 'square', 0.05, -180, d)) }
  stamp() { this.tone(120, 0.22, 'sine', 0.3, -75); this.tone(230, 0.05, 'square', 0.08, -120); this.tone(62, 0.3, 'triangle', 0.16, -20, 0.03) }
  step2() { this.tone(330, 0.07, 'square', 0.04); this.tone(495, 0.12, 'square', 0.04, 0, 0.08) }
  shutter() { this.tone(2400, 0.02, 'square', 0.04); this.tone(1100, 0.05, 'square', 0.04, -400, 0.05) }
  step() { this.tone(70 + Math.random() * 20, 0.035, 'triangle', 0.04) }
  ach() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.09, 'triangle', 0.05, 0, i * 0.08)) }
  radio() { this.tone(1400, 0.03, 'square', 0.025); this.tone(900, 0.04, 'square', 0.02, 0, 0.04) }
  lift() { this.tone(110, 0.9, 'triangle', 0.05, 60) }
  ui() { this.tone(660, 0.04, 'square', 0.03) }
}
