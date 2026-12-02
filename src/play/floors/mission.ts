import type { Game } from '../game'
import { h, button } from '../ui'
import { fill, type AchId, type FloorId } from '../i18n'
import { CONTRACTS, nextFloor } from './contracts'

// Every floor runs the same loop so players only learn it once:
// briefing → one core mechanic → (one boss) → a report that says which real
// work the mechanic stood for. This class owns that loop; a floor supplies its
// copy and its mechanic.

export interface MissionCopy {
  /** Briefing rows: project, when, role, problem. */
  rows: [string, string][]
  job: string
  /** Radio lines when the run starts / ends. */
  start: string[]
  end: string
  /** Column heading for the real side of the mapping table. */
  real: string
  map: [string, string][]
  file: string
  body: string
  href: string
  /** Further reading: blind spots and outcomes that did not become gameplay. */
  more: [string, string][]
}

interface Hooks {
  begin: () => void
  /** Remove carried items and timers when the run ends or is skipped. */
  clear?: () => void
  achs: AchId[]
  /** Extra stat cells for the report. */
  stats?: () => [string, string][]
  /** Runs after a real (not skipped) clear, before the report. */
  cleared?: () => void
}

export const clock = (s: number) => {
  const n = Math.floor(s)
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
}

export class Mission {
  phase: 'brief' | 'run' | 'done' = 'brief'
  elapsed = 0
  miss = 0
  private streak = 0
  private readonly g: Game
  private readonly id: FloorId
  private readonly c: MissionCopy
  private readonly hooks: Hooks

  constructor(g: Game, id: FloorId, c: MissionCopy, hooks: Hooks) {
    this.g = g; this.id = id; this.c = c; this.hooks = hooks
  }

  get running() { return this.phase === 'run' }

  /** Advance the clock; returns true while the run is live. */
  tick(dt: number, active: boolean) {
    if (this.phase !== 'run' || !active) return false
    this.elapsed += dt
    return true
  }

  hud(extra: [string, string][], steps: (boolean | undefined)[] | null = null) {
    this.g.ui.stats([...extra, [this.g.t.mistakes, String(this.miss)], ['', clock(this.elapsed)]])
    this.g.ui.steps(steps, steps?.length ?? 0)
  }

  good(head: string, body: string) {
    this.streak = 0
    this.g.fx.flash = this.g.reduceMotion ? 0 : 0.08
    this.g.ui.toast(head, body)
    this.g.sfx.ok()
  }

  /** A wrong move always says why. Two in a row also gets a hint on the radio. */
  bad(head: string, why: string, hint?: string) {
    this.miss++; this.streak++
    this.g.player.shake = 0.35
    this.g.fx.noise = 0.6
    this.g.ui.toast(head, why, 'bad')
    this.g.sfx.bad()
    if (hint && this.streak >= 2) { this.streak = 0; this.g.ui.say([hint]) }
  }

  briefing() {
    const { g, c } = this, t = g.t
    const [code, name] = t.floors[this.id].split(' · ')
    const start = () => { g.resume(); this.begin() }
    g.showSheet((root) => root.append(
      h('span', { class: 'label' }, fill(t.briefHead, { f: code })),
      h('h2', {}, name),
      h('dl', { class: 'brief' }, ...c.rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('h3', {}, t.briefJobLabel),
      h('p', {}, c.job),
      h('div', { class: 'actions' }, button(t.start, start, 'primary'), button(t.briefSkip, () => this.finish(true))),
    ), start)
  }

  private begin() {
    this.phase = 'run'
    this.elapsed = 0; this.miss = 0; this.streak = 0
    this.g.ui.skipButton(true)
    this.hooks.begin()
    this.g.radioOnce(this.id + 'Start', this.c.start)
  }

  finish(skipped = false) {
    if (this.phase === 'done') return
    const { g } = this
    const floor = g.floor
    this.phase = 'done'
    g.ui.skipButton(false)
    this.hooks.clear?.()
    if (!skipped) {
      g.clearFloor(this.id)
      this.hooks.cleared?.()
      g.ui.say([this.c.end])
    }
    // The player may have left the floor (menu → lobby) before the report is due.
    setTimeout(() => { if (g.floor === floor && g.mode !== 'transition') this.report(skipped) }, skipped ? 0 : 1300)
  }

  private report(skipped: boolean) {
    const { g, c } = this, t = g.t
    const next = nextFloor(g.save.cleared)
    g.showSheet((root) => {
      const stat = (v: string, k: string) => h('div', {}, h('b', {}, v), h('span', {}, k))
      const cells: [string, string][] = [...(this.hooks.stats?.() ?? []), [String(this.miss), t.mistakes], [clock(this.elapsed), t.statTime]]
      const onward = next && next !== this.id
        ? button(fill(t.nextFloor, { f: t.floors[next].split(' · ')[1] }), () => g.leaveTo(next), 'primary')
        : null
      root.append(
        h('span', { class: 'label' }, t.reportLabel),
        h('div', { class: 'stamp', 'aria-hidden': 'true' }, skipped ? t.stampFiled : t.stampCleared),
        h('h2', {}, skipped ? t.filedHead : this.miss === 0 ? t.doneClean : t.doneOk),
        ...(skipped ? [] : [h('div', { class: 'stats', style: `--n:${cells.length}` }, ...cells.map(([v, k]) => stat(v, k)))]),
        g.achChips(this.hooks.achs),
        h('div', { class: 'file' },
          h('span', { class: 'label' }, skipped ? t.mapLabelFiled : t.mapLabel),
          h('div', { class: 'map' }, ...c.map.map(([a, b]) => h('div', {},
            h('span', {}, h('b', {}, t.mapGame), a), h('span', { class: 'arrow' }, '→'), h('span', {}, h('b', {}, c.real), b))))),
        h('div', { class: 'file' },
          h('span', { class: 'label' }, t.fileLabel),
          h('h2', {}, c.file),
          h('p', {}, c.body),
          h('h3', {}, skipped ? t.contractsHere : t.contractsAdded),
          h('ul', { class: 'list' }, ...CONTRACTS[this.id].map((r) => h('li', {}, r.text[g.lang]))),
          ...(c.more.length ? [h('h3', {}, t.moreLabel), ...c.more.map(([k, v]) => h('p', {}, h('strong', {}, k), ' ', v))] : [])),
        h('div', { class: 'actions' },
          onward,
          h('a', { href: c.href, target: '_blank', rel: 'noopener' }, t.readCase),
          button(t.playAgain, () => g.leaveTo(this.id)),
          button(t.backToLobby, () => g.leaveTo('lobby')),
        ),
      )
    })
  }
}
