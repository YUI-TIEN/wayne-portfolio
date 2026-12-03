import * as THREE from 'three'
import { DitherRenderer, PALETTES, type Grain, type RenderStyle } from './engine/render'
import { Kit, type Bounds, type Target } from './engine/kit'
import { Input } from './engine/input'
import { Player } from './engine/player'
import { Sfx, pauseAudio } from './engine/audio'
import { Music, type Theme } from './engine/music'
import { writeSave, type SaveData } from './engine/save'
import { UI, h, button } from './ui'
import { STRINGS, type AchId, type FloorId, type Lang, type Strings } from './i18n'
import { CONTRACTS, allCleared } from './floors/contracts'

export type FloorKey = FloorId | 'lobby'

export interface Floor {
  id: FloorKey
  title: string
  bounds: Bounds
  spawn: [x: number, z: number, yaw: number]
  /** `active` is false while a sheet or the title screen is open: animate, but don't advance timers. */
  update(dt: number, time: number, active: boolean): void
  objective(): string
  enter?(): void
  /** Background music theme for this floor. */
  music?: Theme
  /** Jump straight to the floor's case file. `skippable` says whether that makes sense right now. */
  skip?(): void
  skippable?(): boolean
  /** Show the rules of this floor again (menu). */
  help?(): void
  /** What Use would do at a distance, when nothing in arm's reach is under the crosshair. */
  reach?(): Target | null
  /** Use pressed with nothing under the crosshair. */
  useAir?(): void
  /** Other keys while playing (digits as shortcuts). */
  key?(code: string): void
  /** Puzzle key for scripts/play-through.mjs (the speaker map is only drawn, so a test cannot read it). */
  answers?: Record<string, string>
}
export type FloorFactory = (g: Game) => Floor

type Mode = 'title' | 'play' | 'sheet' | 'transition'

export class Game {
  readonly t: Strings
  readonly lang: Lang
  readonly save: SaveData
  readonly ui: UI
  readonly sfx = new Sfx()
  readonly music = new Music()
  readonly input: Input
  readonly player: Player
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.1, 60)
  readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  /** `hold` freezes the floor for a few frames on impact, `slow` runs it at a third speed; seconds left. `dark` 0..1 hides outlines that no light reaches. */
  readonly fx = { flash: 0, noise: 0, hold: 0, slow: 0, dark: 0 }
  /** The player's own lamp: one for the whole game, floors only set its strength. */
  readonly lamp = new THREE.PointLight(0xffffff, 2, 6, 1.4)
  kit = new Kit()
  floor: Floor | null = null
  mode: Mode = 'title'
  private readonly dr: DitherRenderer
  private readonly factories: Record<string, FloorFactory>
  private readonly ray = new THREE.Raycaster()
  private readonly center = new THREE.Vector2(0, 0)
  private target: Target | null = null
  /** Far receiver under the crosshair while something is in hand: Use throws. */
  private aim: Kit['throws'][number] | null = null
  private sheetEsc: (() => void) | null = null
  private sheetOpenedAt = 0
  private resumedAt = 0
  private fade = 0
  private fadeTo = 0
  private last = performance.now()
  /** Slow-machine detector: seconds watched, frames in them, and how often it came out slow. */
  private watch = { t: 0, n: 0, slow: 0 }

  constructor(canvas: HTMLCanvasElement, lang: Lang, save: SaveData, factories: Record<string, FloorFactory>) {
    this.lang = lang
    this.t = STRINGS[lang]
    this.save = save
    this.factories = factories
    this.sfx.on = save.sound
    this.music.on = save.music
    this.ui = new UI(this.t)
    this.dr = new DitherRenderer(canvas, this.camera, save.grain ?? 'fine')
    this.camera.add(this.lamp)
    this.applyPalette()
    this.dr.setStyle(save.style ?? 'etch')
    this.player = new Player(this.camera, this.reduceMotion)
    this.input = new Input(canvas, {
      use: () => this.use(),
      menu: () => this.menu(),
      key: (code) => { if (this.mode === 'play') this.floor?.key?.(code) },
      unlocked: () => { if (this.mode === 'play') this.menu() },
    })
    this.input.sensitivity = save.sens ?? 1
    this.ray.far = 3.8
    addEventListener('resize', () => this.dr.resize())
    // Another tab in front: frames stop by themselves, sound has to be told.
    document.addEventListener('visibilitychange', () => pauseAudio(document.hidden))
    // Capture phase, so closing a window with Esc runs before (and stops) the
    // input handler that would treat the same Esc as "open the menu".
    addEventListener('keydown', (e) => this.onKey(e), { capture: true })
    document.getElementById('bPause')?.addEventListener('click', (e) => { e.stopPropagation(); this.menu() })
    document.getElementById('bSkip')?.addEventListener('click', (e) => { e.stopPropagation(); this.floor?.skip?.() })
    if (this.input.isTouch) (document.getElementById('touch') as HTMLElement).hidden = false
  }

  persist() { writeSave(this.save) }

  unlock(id: AchId) {
    if (this.save.achs.includes(id)) return
    this.save.achs.push(id); this.persist()
    const [head, body] = this.t.achs[id]
    this.ui.toast('★ ' + head, body, 'ach')
    this.sfx.ach()
  }

  /** Timed parts of a floor run this much faster: 1 normally, more on call. */
  get pace() { return this.save.oncall ? 1.6 : 1 }

  private applyPalette() {
    const p = PALETTES[allCleared(this.save.cleared) ? this.save.palette ?? 0 : 0] ?? PALETTES[0]
    this.dr.setPalette(p)
    document.documentElement.style.setProperty('--ink', p.ink)
    document.documentElement.style.setProperty('--lit', p.lit)
  }

  /** Mark a floor done and file its contracts in the binder. */
  clearFloor(id: FloorId) {
    const s = this.save
    if (!s.cleared.includes(id)) s.cleared.push(id)
    for (const c of CONTRACTS[id]) if (!s.rules.includes(c.id)) s.rules.push(c.id)
    this.persist()
    this.ui.rail(id, s.cleared)
    if (allCleared(s.cleared)) this.unlock('stack')
  }

  achChips(ids: AchId[]) {
    return h('div', { class: 'chips' }, ...ids.map((id) => {
      const got = this.save.achs.includes(id), [name, how] = this.t.achs[id]
      return h('span', got ? { title: how } : { class: 'locked', title: how }, (got ? '★ ' : '☆ ') + name)
    }))
  }

  /** Close whatever page is open and take the lift. */
  leaveTo(id: FloorKey) {
    this.sheetEsc = null
    this.ui.sheet(null)
    this.sfx.lift()
    void this.goto(id)
  }

  /** Radio lines that play once per save. */
  radioOnce(key: string, lines: string[]) {
    if (this.save.heard.includes(key)) return
    this.save.heard.push(key); this.persist()
    this.ui.say(lines)
  }

  /** Load a floor behind the current screen. Fades out and back in unless `instant`. */
  async goto(id: FloorKey, instant = false) {
    const make = this.factories[id]
    if (!make || this.mode === 'transition') return
    const prev = this.mode
    this.mode = 'transition'
    this.input.active = false
    this.ui.target(null, '')
    // Leaving through a button: take the mouse back now, while the click still counts as a gesture.
    if (id === 'lobby' && !instant) this.input.lock()
    if (!instant) { this.fadeTo = 1; await wait(this.reduceMotion ? 0 : 420) }
    this.kit.dispose()
    this.kit = new Kit()
    // Anything still in the player's hand belongs to the old floor.
    for (const o of [...this.camera.children]) if (o !== this.lamp) this.camera.remove(o)
    this.kit.scene.add(this.camera)
    this.lamp.intensity = 2
    this.fx.hold = this.fx.slow = this.fx.dark = 0
    const f = make(this)
    this.floor = f
    this.player.place(...f.spawn)
    this.ui.floor(f.title)
    this.ui.rail(id, this.save.cleared)
    this.ui.stats([]); this.ui.steps(null); this.ui.hand(null); this.ui.skipButton(false)
    // Radio lines are about the floor they were said on; don't carry them across.
    this.ui.clearRadio()
    this.ui.step(); this.ui.hideStepCard(); this.ui.chain(0)
    this.ui.objective(f.objective())
    this.music.setTheme(f.music ?? 'silent')
    this.fadeTo = 0
    if (instant) { this.fade = 0; this.mode = prev === 'title' ? 'title' : 'play' }
    else { await wait(this.reduceMotion ? 0 : 300); this.mode = 'play' }
    if (this.mode === 'play') this.input.active = true
    f.enter?.()
  }

  /**
   * Open an overlay sheet; the world keeps animating but the player is frozen.
   * `onEsc` is what Esc does while it is open (default: close it and play on).
   */
  showSheet(build: (root: HTMLElement) => void, onEsc: () => void = () => this.resume()) {
    this.mode = 'sheet'
    this.input.active = false
    this.input.unlock()
    this.ui.target(null, '')
    this.ui.sheet(build)
    this.sheetEsc = onEsc
    this.sheetOpenedAt = performance.now()
  }

  private onKey(e: KeyboardEvent) {
    if (e.code !== 'Escape' || e.repeat || this.mode !== 'sheet' || !this.sheetEsc) return
    // The Esc that released pointer lock can arrive right after the menu it opened.
    if (performance.now() - this.sheetOpenedAt < 250) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const f = this.sheetEsc
    this.sheetEsc = null
    f()
  }

  /**
   * One Esc press must do one thing. Right after a window closes (or play
   * resumes), a second Esc event or a browser pointer-lock release from the
   * same press would otherwise reopen the menu.
   */
  private escQuiet() { return performance.now() - this.resumedAt < 500 }

  /** Close the sheet and hand control back (also re-grabs the pointer; call from a click). */
  resume() {
    this.sheetEsc = null
    this.ui.sheet(null)
    this.mode = 'play'
    this.input.active = true
    this.ui.hud(true)
    this.resumedAt = performance.now()
    this.input.lock()
  }

  menu() {
    if (this.mode !== 'play' || this.escQuiet()) return
    const t = this.t
    this.showSheet((root) => {
      const langSeg = h('span', { class: 'seg' })
      for (const [code, label] of [['en', 'EN'], ['zh-tw', '中文']] as const) {
        const b = button(label, () => { this.save.lang = code; this.persist(); location.search = '?lang=' + code })
        b.setAttribute('aria-pressed', String(this.lang === code))
        langSeg.append(b)
      }
      const sound = button(this.sfx.on ? t.soundOn : t.soundOff, () => {
        this.sfx.on = !this.sfx.on; this.save.sound = this.sfx.on; this.persist()
        sound.textContent = this.sfx.on ? t.soundOn : t.soundOff; this.sfx.ui()
      })
      const music = button(this.music.on ? t.musicOn : t.musicOff, () => {
        this.music.setOn(!this.music.on); this.save.music = this.music.on; this.persist()
        music.textContent = this.music.on ? t.musicOn : t.musicOff
      })
      const grainSeg = h('span', { class: 'seg' })
      const grains: Grain[] = ['fine', 'medium', 'coarse']
      const grainBtns = grains.map((gr) => {
        const b = button(t.grains[gr], () => {
          this.save.grain = gr; this.persist(); this.dr.setGrain(gr); this.sfx.ui()
          grainBtns.forEach((x, i) => x.setAttribute('aria-pressed', String(grains[i] === gr)))
        })
        b.setAttribute('aria-pressed', String((this.save.grain ?? 'fine') === gr))
        grainSeg.append(b)
        return b
      })
      const sens = h('input', { type: 'range', id: 'sens', min: '0.2', max: '3', step: '0.1', value: String(this.input.sensitivity), 'aria-label': t.sensLabel }) as HTMLInputElement
      const sensOut = h('output', { for: 'sens' }, this.input.sensitivity.toFixed(1) + '×')
      sens.addEventListener('input', () => {
        this.input.sensitivity = this.save.sens = Number(sens.value); this.persist()
        sensOut.textContent = this.input.sensitivity.toFixed(1) + '×'
      })
      const styleSeg = h('span', { class: 'seg' })
      const styles: RenderStyle[] = ['etch', 'dots']
      const styleBtns = styles.map((s) => {
        const b = button(t.styles[s], () => {
          this.save.style = s; this.persist(); this.dr.setStyle(s); this.sfx.ui()
          styleBtns.forEach((x, i) => x.setAttribute('aria-pressed', String(styles[i] === s)))
        })
        b.setAttribute('aria-pressed', String((this.save.style ?? 'etch') === s))
        styleSeg.append(b)
        return b
      })
      root.append(
        h('span', { class: 'label' }, this.floor?.title ?? ''),
        h('h2', {}, t.paused),
        h('p', {}, t.pausedBody),
        h('div', { class: 'actions' },
          button(t.resume, () => this.resume(), 'primary'),
          this.floor?.help && this.floor.skippable?.() ? button(t.howButton, () => this.floor?.help?.()) : null,
          this.floor?.skippable?.() ? button(t.skipToFile, () => this.floor?.skip?.()) : null,
          this.floor?.id !== 'lobby' ? button(t.backToLobby, () => this.leaveTo('lobby')) : null,
        ),
        h('div', { class: 'settings' },
          h('span', { class: 'label' }, t.language), langSeg,
          h('span', { class: 'label' }, t.sensLabel), h('span', { class: 'slider' }, sens, sensOut),
          h('span', { class: 'label' }, t.styleLabel), styleSeg,
          h('span', { class: 'label' }, t.grainLabel), grainSeg,
          h('span', { class: 'label' }, t.musicLabel), music,
          h('span', { class: 'label' }, t.soundLabel), sound,
          ...(allCleared(this.save.cleared) ? this.rewards() : [])),
        h('p', { class: 'fine' }, t.readerPrompt + ' ', h('a', { href: t.readerHref }, t.readerLink)),
      )
    })
  }

  /** Menu rows that appear once the six floors are cleared. */
  private rewards() {
    const t = this.t
    const pal = h('span', { class: 'seg' })
    const pb = PALETTES.map((p, i) => {
      const b = button(p.name, () => {
        this.save.palette = i; this.persist(); this.applyPalette(); this.sfx.ui()
        pb.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)))
      })
      b.setAttribute('aria-pressed', String((this.save.palette ?? 0) === i))
      pal.append(b)
      return b
    })
    const call = button(this.save.oncall ? t.oncallOn : t.oncallOff, () => {
      this.save.oncall = !this.save.oncall; this.persist(); this.sfx.ui()
      call.textContent = this.save.oncall ? t.oncallOn : t.oncallOff
    })
    return [h('span', { class: 'label' }, t.paletteLabel), pal, h('span', { class: 'label' }, t.oncallLabel), call]
  }

  /** The receiver closest to the crosshair, within a few degrees and out of arm's reach. */
  private throwAim() {
    let best: Kit['throws'][number] | null = null, near = 0.14
    const dir = this.ray.ray.direction
    for (const r of this.kit.throws) {
      if (r.name() === null) continue
      const to = r.pos.clone().sub(this.camera.position), d = to.length()
      if (d < 2.6 || d > 22) continue
      // The target looks smaller far away; keep a minimum so it stays friendly.
      const a = to.angleTo(dir)
      if (a < near) { near = a; best = r }
    }
    return best
  }

  private use() {
    if (this.mode !== 'play') return
    if (this.target) this.target.use()
    else if (this.aim) { this.sfx.toss(); this.aim.use() }
    else this.floor?.useAir?.()
  }

  start() {
    const loop = (now: number) => {
      requestAnimationFrame(loop)
      this.frame(now)
    }
    requestAnimationFrame(loop)
  }

  /**
   * Under about 32 fps for three windows in a row, drop one quality level. Only while
   * playing, and only if the player has not picked a grain themselves.
   */
  private keepUp(raw: number) {
    const w = this.watch
    if (this.mode !== 'play' || this.save.grain || raw > 0.5) { w.t = w.n = w.slow = 0; return }
    w.t += raw; w.n++
    if (w.t < 1.5) return
    w.slow = w.n / w.t < 32 ? w.slow + 1 : 0
    w.t = w.n = 0
    if (w.slow >= 3) { w.slow = 0; this.dr.degrade() }
  }

  private frame(now: number) {
    this.keepUp((now - this.last) / 1000)
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const time = now / 1000
    const f = this.floor
    if (!f) return
    let fdt = dt
    if (this.fx.hold > 0) { this.fx.hold -= dt; fdt *= 0.04 } else if (this.fx.slow > 0) { this.fx.slow -= dt; fdt *= 0.32 }

    if (this.mode === 'play') {
      if (this.player.update(this.player.grounded ? dt : fdt, this.input, f.bounds, this.kit.colliders, this.kit.platforms)) this.sfx.step()
    } else if (this.mode === 'title') {
      // Attract mode behind the title screen: a slow drift through the lobby.
      this.player.yaw = Math.sin(time * 0.12) * 0.6
      this.player.pitch = -0.02 + Math.sin(time * 0.2) * 0.04
      this.player.pos.set(Math.sin(time * 0.1) * 2.2, 1.6, f.spawn[1] + 0.5 + Math.cos(time * 0.13) * 1.2)
    }
    Object.assign(this.sfx.ear, { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z, yaw: this.player.yaw })
    f.update(fdt, time, this.mode === 'play')
    for (const tick of this.kit.tickers) tick(fdt, time)
    this.player.apply(dt)

    if (this.mode === 'play') {
      this.ray.setFromCamera(this.center, this.camera)
      const hit = this.ray.intersectObjects(this.kit.interact, false)[0]
      this.target = hit ? (hit.object.userData.target as Target) : null
      // Labels of things that can be used now start with the verb; anything else does not block a throw.
      this.aim = this.target?.label().startsWith('[') ? null : this.throwAim()
      if (this.aim) this.target = null
      if (!this.aim && !this.target?.label().startsWith('[')) this.target = f.reach?.() ?? this.target
      this.ui.target(this.target ? this.target.label() : this.aim ? `[${this.verb}] ${this.t.throwTo}: ${this.aim.name()}` : null, this.target?.peek?.() ?? '')
      this.ui.objective(f.objective())
      this.ui.clickHint(this.input.needsClick)
    } else { this.target = null; this.ui.clickHint(false) }

    if (this.mode !== 'title' && this.ui.updateRadio(dt)) this.sfx.radio()
    this.music.setDuck(this.ui.radioBusy())

    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 9)
    this.fx.flash = Math.max(0, this.fx.flash - dt)
    this.fx.noise = Math.max(0, this.fx.noise - dt * 1.6)
    this.kit.shadowTurn(this.dr.level ? 1 : 2)
    this.dr.render(this.kit.scene, { invert: this.fx.flash > 0 ? 1 : 0, noise: this.fx.noise, time, fade: this.fade, dark: this.fx.dark })
  }

  /** What the crosshair is on right now (floors use it for hover highlights). */
  get current() { return this.target }

  /** Prompt verb for the current input method. */
  get verb() { return this.input.isTouch ? this.t.tap : this.t.click }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
