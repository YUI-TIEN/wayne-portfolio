import { audioCtx } from './audio'

// Generative background score, synthesized live with Web Audio (no audio
// files). A look-ahead scheduler plays 16th-note steps; each floor has a
// theme: tempo, a chord loop, and which voices play.

export type Theme = 'lobby' | 'bay' | 'roof' | 'foundry' | 'hall' | 'shaft' | 'field' | 'night' | 'workshop' | 'silent'

interface ThemeDef {
  bpm: number
  /** One chord per two bars, as MIDI notes. */
  chords: number[][]
  /** 16 steps per bar; 1 = play the bass root on that step. */
  bass: number[] | null
  hats: number[] | null
  /** Chance per 8th note of a bell from the chord's scale. */
  bell: number
  cutoff: number
}

const THEMES: Record<Exclude<Theme, 'silent'>, ThemeDef> = {
  // A minor, slow and roomy: Am9 – Fmaj7 – Cmaj7 – G6
  lobby: {
    bpm: 72,
    chords: [[45, 57, 60, 64, 71], [41, 57, 60, 64, 69], [48, 55, 59, 64, 67], [43, 55, 59, 62, 64]],
    bass: null, hats: null, bell: 0.14, cutoff: 1100,
  },
  // D dorian, a working pulse: Dm9 – Bbmaj7 – F – C6
  bay: {
    bpm: 96,
    chords: [[38, 57, 60, 64, 65], [34, 58, 62, 65, 69], [41, 57, 60, 65, 69], [36, 55, 60, 64, 67]],
    bass: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    hats: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
    bell: 0.2, cutoff: 1500,
  },
  // F major, night and unhurried
  roof: {
    bpm: 64,
    chords: [[41, 57, 60, 64, 69], [45, 55, 60, 64, 67], [46, 57, 58, 62, 65], [36, 55, 60, 62, 64]],
    bass: null, hats: null, bell: 0.22, cutoff: 900,
  },
  // E minor, heavy machinery
  foundry: {
    bpm: 108,
    chords: [[40, 55, 59, 64, 66], [36, 55, 60, 64, 67], [43, 55, 59, 62, 66], [38, 54, 57, 62, 66]],
    bass: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    hats: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    bell: 0.08, cutoff: 1300,
  },
  // G major, on air
  hall: {
    bpm: 116,
    chords: [[43, 59, 62, 66, 69], [40, 59, 62, 64, 67], [36, 60, 64, 67, 71], [38, 57, 62, 66, 69]],
    bass: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    hats: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    bell: 0.3, cutoff: 2000,
  },
  // C minor, a long way down
  shaft: {
    bpm: 80,
    chords: [[36, 55, 60, 63, 67], [44, 56, 60, 63, 67], [39, 55, 58, 63, 65], [43, 55, 58, 62, 65]],
    bass: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    hats: null, bell: 0.26, cutoff: 1000,
  },
  // B minor resolving to D: the last floor
  field: {
    bpm: 70,
    chords: [[47, 54, 59, 62, 66], [43, 55, 59, 62, 66], [38, 54, 57, 62, 64], [45, 52, 57, 61, 64]],
    bass: null, hats: null, bell: 0.16, cutoff: 1200,
  },
  // Almost nothing: room for footsteps
  night: {
    bpm: 44,
    chords: [[35, 47, 54, 60], [34, 46, 53, 59], [35, 47, 54, 62], [33, 45, 52, 58]],
    bass: null, hats: null, bell: 0.03, cutoff: 420,
  },
  // A major, small and bright
  workshop: {
    bpm: 92,
    chords: [[45, 57, 61, 64, 68], [42, 57, 61, 64, 66], [38, 57, 62, 66, 69], [40, 56, 59, 64, 66]],
    bass: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    hats: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    bell: 0.34, cutoff: 1600,
  },
}

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

export class Music {
  on = true
  private theme: Theme = 'silent'
  private master: GainNode | null = null
  private padBus: GainNode | null = null
  private wet: GainNode | null = null
  private delay: DelayNode | null = null
  private noise: AudioBuffer | null = null
  private step = 0
  private nextAt = 0
  private duck = 1
  private readonly level = 0.2

  /** Call from a user gesture (browsers block audio until then). */
  start() {
    if (!this.on) return
    const ctx = audioCtx()
    if (!ctx || this.master) return
    this.master = ctx.createGain()
    this.master.gain.value = 0
    const comp = ctx.createDynamicsCompressor()
    this.master.connect(comp).connect(ctx.destination)
    // Reverb from a generated impulse: decaying stereo noise.
    const rev = ctx.createConvolver()
    const len = Math.floor(ctx.sampleRate * 2.8)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    rev.buffer = ir
    this.wet = ctx.createGain(); this.wet.gain.value = 0.55
    this.wet.connect(rev).connect(this.master)
    // Dotted-eighth echo for the bells.
    this.delay = ctx.createDelay(2)
    const fb = ctx.createGain(); fb.gain.value = 0.32
    const dl = ctx.createGain(); dl.gain.value = 0.35
    this.delay.connect(fb).connect(this.delay)
    this.delay.connect(dl).connect(this.master)
    this.padBus = ctx.createGain(); this.padBus.gain.value = 1
    this.padBus.connect(this.master); this.padBus.connect(this.wet)
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    this.noise = nb
    this.nextAt = ctx.currentTime + 0.1
    // Runs for the page's lifetime; schedule() is a no-op while music is off or silent.
    window.setInterval(() => this.schedule(), 90)
    this.fadeTo(this.theme === 'silent' ? 0 : this.level * this.duck, 1.5)
  }

  setOn(on: boolean) {
    this.on = on
    if (on) { this.start(); this.fadeTo(this.theme === 'silent' ? 0 : this.level * this.duck, 0.8) }
    else this.fadeTo(0, 0.4)
  }

  /** Cross-fade to another floor's theme. */
  setTheme(t: Theme) {
    if (t === this.theme) return
    const ctx = audioCtx()
    if (!this.master || !ctx) { this.theme = t; return }
    this.fadeTo(0, 0.7)
    window.setTimeout(() => {
      this.theme = t
      this.step = 0
      this.nextAt = ctx.currentTime + 0.1
      if (this.on && t !== 'silent') this.fadeTo(this.level * this.duck, 1.6)
    }, 750)
  }

  /** Lower the music while Wayne talks on the radio. */
  setDuck(talking: boolean) {
    const d = talking ? 0.5 : 1
    if (d === this.duck) return
    this.duck = d
    if (this.on && this.theme !== 'silent') this.fadeTo(this.level * d, 0.5)
  }

  private fadeTo(v: number, secs: number) {
    const ctx = audioCtx()
    if (!ctx || !this.master) return
    const g = this.master.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setValueAtTime(g.value, ctx.currentTime)
    g.linearRampToValueAtTime(v, ctx.currentTime + secs)
  }

  private schedule() {
    const ctx = audioCtx()
    if (!ctx || this.theme === 'silent' || !this.on) return
    const def = THEMES[this.theme]
    const stepDur = 60 / def.bpm / 4
    while (this.nextAt < ctx.currentTime + 0.35) {
      this.play(def, this.step, this.nextAt, stepDur)
      this.nextAt += stepDur
      this.step++
    }
  }

  private play(def: ThemeDef, step: number, t: number, sd: number) {
    if (this.delay) this.delay.delayTime.value = sd * 3
    const inBar = step % 16
    const bar = Math.floor(step / 16)
    const chord = def.chords[Math.floor(bar / 2) % def.chords.length]
    if (inBar === 0 && bar % 2 === 0) this.pad(chord.slice(1), t, sd * 32, def.cutoff)
    if (inBar === 0) this.sub(chord[0], t, sd * 14)
    if (def.bass && def.bass[inBar]) this.bass(chord[0] + (inBar === 7 ? 12 : 0), t, sd * 1.6)
    if (def.hats && def.hats[inBar]) this.hat(t)
    if (inBar % 2 === 0 && Math.random() < def.bell) {
      const pool = chord.slice(1)
      this.bell(pool[Math.floor(Math.random() * pool.length)] + 12, t)
    }
  }

  private pad(notes: number[], t: number, dur: number, cutoff: number) {
    const ctx = audioCtx()
    if (!ctx || !this.padBus) return
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = 0.4
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.05, t + 1.6)
    g.gain.setValueAtTime(0.05, t + dur - 1.2)
    g.gain.linearRampToValueAtTime(0, t + dur + 0.8)
    lp.connect(g).connect(this.padBus)
    for (const n of notes) {
      for (const det of [-7, 6]) {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det
        o.connect(lp); o.start(t); o.stop(t + dur + 1)
      }
    }
  }

  private sub(n: number, t: number, dur: number) {
    const ctx = audioCtx()
    if (!ctx || !this.master) return
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = hz(n - 12)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.1)
  }

  private bass(n: number, t: number, dur: number) {
    const ctx = audioCtx()
    if (!ctx || !this.master) return
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = 'square'; o.frequency.value = hz(n)
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur)
    g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(lp).connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05)
  }

  private hat(t: number) {
    const ctx = audioCtx()
    if (!ctx || !this.master || !this.noise) return
    const s = ctx.createBufferSource(); s.buffer = this.noise
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000
    const g = ctx.createGain(); g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
    s.connect(hp).connect(g).connect(this.master); s.start(t); s.stop(t + 0.06)
  }

  private bell(n: number, t: number) {
    const ctx = audioCtx()
    if (!ctx || !this.master || !this.delay || !this.wet) return
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2)
    g.connect(this.master); g.connect(this.delay); g.connect(this.wet)
    for (const [ratio, amp] of [[1, 1], [2.76, 0.25], [5.4, 0.08]]) {
      const o = ctx.createOscillator(), og = ctx.createGain()
      o.type = 'sine'; o.frequency.value = hz(n) * ratio; og.gain.value = amp
      o.connect(og).connect(g); o.start(t); o.stop(t + 2.3)
    }
  }
}
