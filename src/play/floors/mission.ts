import type { Game } from '../game'
import { h, button } from '../ui'
import { fill, type AchId, type FloorId } from '../i18n'
import { CONTRACTS, MAIN_FLOORS, nextFloor } from './contracts'
import { GUIDE, type Guide } from './guide'
import type { Rank } from '../engine/save'

// Every floor runs the same loop so players only learn it once:
// briefing → one core mechanic → (one boss) → a report that says which real
// work the mechanic stood for. This class owns that loop; a floor supplies its
// copy and its mechanic.

export interface MissionCopy {
  /** Briefing rows: project, when, role, problem. */
  rows: [string, string][]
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
  /** Which of the guide's steps the player is on. */
  step: () => number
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
  private chain = 0
  private bestChain = 0
  private at = -1
  private furthest = -1
  /** Seconds without progress; a stuck player gets the step's hint, others never hear it. */
  private idle = 0
  private readonly guide: Guide
  private readonly g: Game
  private readonly id: FloorId
  private readonly c: MissionCopy
  private readonly hooks: Hooks

  constructor(g: Game, id: FloorId, c: MissionCopy, hooks: Hooks) {
    this.g = g; this.id = id; this.c = c; this.hooks = hooks
    this.guide = GUIDE[g.lang][id]
  }

  get running() { return this.phase === 'run' }

  /** Advance the clock; returns true while the run is live. */
  tick(dt: number, active: boolean) {
    if (this.phase !== 'run' || !active) return false
    this.elapsed += dt
    this.idle += dt
    const s = Math.min(this.hooks.step(), this.guide.steps.length - 1), st = this.guide.steps[s], t = this.g.t
    if (s !== this.at) {
      this.at = s; this.idle = 0
      const head = fill(t.stepOf, { a: String(s + 1), b: String(this.guide.steps.length) })
      this.g.ui.step(`${head} · ${st.name}`)
      // Steps can repeat (a new poster, a new part); only the first visit gets a title card.
      if (s > this.furthest) {
        this.furthest = s
        this.g.ui.stepCard(st.boss ? t.bossTag : head, st.name, st.how, st.boss)
        if (!st.boss) this.g.sfx.step2()
      }
    } else if (this.idle > 45) { this.idle = -30; this.g.ui.say([st.hint]) }
    return true
  }

  hud(extra: [string, string][], steps: (boolean | undefined)[] | null = null) {
    this.g.ui.stats([...extra, [this.g.t.mistakes, String(this.miss)], ['', clock(this.elapsed)]])
    this.g.ui.steps(steps, steps?.length ?? 0)
  }

  good(head: string, body: string) {
    this.streak = 0; this.idle = 0
    this.bestChain = Math.max(this.bestChain, ++this.chain)
    this.g.ui.chain(this.chain)
    this.g.fx.flash = this.g.reduceMotion ? 0 : 0.08
    this.g.ui.toast(head, body)
    this.g.sfx.ok(this.chain)
  }

  /** Same, without stopping to say so: for floors where this happens every second. */
  hit() {
    this.streak = 0; this.idle = 0
    this.bestChain = Math.max(this.bestChain, ++this.chain)
    this.g.ui.chain(this.chain)
  }

  /** Progress without a score: reading, listening. */
  calm() { this.idle = 0 }

  /** A wrong move always says why. Two in a row also gets a hint on the radio. */
  bad(head: string, why: string, hint?: string) {
    this.miss++; this.streak++; this.idle = 0; this.chain = 0
    this.g.ui.chain(0)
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
      h('span', { class: 'label' }, `${fill(t.briefHead, { f: code })} · ${fill(t.minutes, { n: this.guide.minutes })}`),
      h('h2', {}, name),
      h('p', { class: 'why' }, this.guide.why),
      ...this.rules(false),
      h('div', { class: 'actions' }, button(t.start, start, 'primary'), button(t.briefSkip, () => this.finish(true))),
      h('h3', {}, t.briefFacts),
      h('dl', { class: 'brief' }, ...c.rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
    ), start)
  }

  /** Steps, what counts as a mistake, when it is done. The boss stays unnamed until it has appeared. */
  private rules(current: boolean) {
    const { guide: gd, g } = this, t = g.t
    const boss = gd.steps.findIndex((s) => s.boss)
    const known = boss < 0 || this.furthest >= boss ? gd.steps : [...gd.steps.slice(0, boss), { name: t.hidden, how: t.hiddenLine }]
    return [
      h('h3', {}, t.howTitle),
      h('ol', { class: 'steps' }, ...known.map((s, i) => h('li', current && i === this.at ? { class: 'now' } : {}, h('b', {}, s.name), h('span', {}, s.how)))),
      h('dl', { class: 'terms' }, h('dt', {}, t.mistakeLabel), h('dd', {}, gd.mistake), h('dt', {}, t.doneLabel), h('dd', {}, gd.done),
        h('dt', {}, t.sLabel), h('dd', {}, fill(t.sRule, { t: clock(gd.par) }) + (g.save.best[this.id] ? ` ${fill(t.sBest, { r: g.save.best[this.id]?.rank ?? '', t: clock(g.save.best[this.id]?.time ?? 0) })}` : ''))),
    ]
  }

  /** The same rules again, from the menu. */
  help() {
    const { g } = this
    g.showSheet((root) => root.append(
      h('span', { class: 'label' }, g.t.howButton), h('h2', {}, g.t.floors[this.id].split(' · ')[1]),
      ...this.rules(true), h('div', { class: 'actions' }, button(g.t.resume, () => g.resume(), 'primary')),
    ))
  }

  private begin() {
    this.phase = 'run'
    this.elapsed = 0; this.miss = 0; this.streak = 0; this.idle = 0; this.at = -1; this.furthest = -1; this.chain = 0; this.bestChain = 0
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
    g.ui.step(); g.ui.hideStepCard(); g.ui.chain(0)
    this.hooks.clear?.()
    if (!skipped) {
      g.clearFloor(this.id)
      this.hooks.cleared?.()
      g.ui.say([this.c.end])
    }
    // The player may have left the floor (menu → lobby) before the report is due.
    setTimeout(() => { if (g.floor === floor && g.mode !== 'transition') this.report(skipped) }, skipped ? 0 : 1300)
  }

  /** S is a clean run inside par; A forgives one or the other. */
  private rank(): Rank {
    const quick = this.elapsed <= this.guide.par
    return this.miss === 0 ? (quick ? 'S' : 'A') : this.miss === 1 && quick ? 'A' : this.miss <= 3 ? 'B' : 'C'
  }

  /** Keep the better run. Returns whether this one is it. */
  private record(rank: Rank) {
    const { g, id } = this, old = g.save.best[id]
    const better = !old || rank < old.rank && old.rank !== 'S' || rank === 'S' && old.rank !== 'S' || rank === old.rank && this.elapsed < old.time
    if (better) { g.save.best[id] = { rank, time: Math.round(this.elapsed) }; g.persist() }
    if (MAIN_FLOORS.every((f) => g.save.best[f]?.rank === 'S')) g.unlock('allS')
    return better && !!old
  }

  private report(skipped: boolean) {
    const { g, c } = this, t = g.t
    const rank = this.rank(), record = !skipped && this.record(rank)
    const over = Math.ceil(this.elapsed - this.guide.par)
    const toS = [this.miss ? fill(t.sMiss, { n: String(this.miss) }) : '', over > 0 ? fill(t.sTime, { n: clock(over) }) : ''].filter(Boolean).join(t.sAnd)
    const next = nextFloor(g.save.cleared)
    g.showSheet((root) => {
      const stat = (v: string, k: string) => h('div', {}, h('b', {}, v), h('span', {}, k))
      const cells: [string, string][] = [...(this.hooks.stats?.() ?? []), [String(this.miss), t.mistakes], ['×' + this.bestChain, t.statChain], [clock(this.elapsed), t.statTime]]
      const onward = next && next !== this.id
        ? button(fill(t.nextFloor, { f: t.floors[next].split(' · ')[1] }), () => g.leaveTo(next), 'primary')
        : null
      root.append(
        h('span', { class: 'label' }, t.reportLabel),
        h('h2', { class: 'stamped' }, skipped ? t.filedHead : this.miss === 0 ? t.doneClean : t.doneOk),
        ...(skipped ? [] : [h('p', { class: 'why' }, this.guide.result[this.miss === 0 ? 0 : this.miss <= 3 ? 1 : 2]),
          h('div', { class: 'rank' }, h('b', {}, rank), h('span', {}, (record ? t.record + ' ' : '') + (rank === 'S' ? t.sDone : fill(t.sFrom, { x: toS }))))]),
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
        ...(next && next !== this.id ? [h('p', { class: 'hook' }, h('strong', {}, fill(t.nextUp, { f: t.floors[next].split(' · ')[1] })), ' ', GUIDE[g.lang][next].why)] : []),
        h('div', { class: 'actions' },
          onward,
          h('a', { href: c.href, target: '_blank', rel: 'noopener' }, t.readCase),
          button(t.playAgain, () => g.leaveTo(this.id)),
          button(t.backToLobby, () => g.leaveTo('lobby')),
        ),
      )
      g.ui.stampPage(root, skipped ? t.stampFiled : `${t.stampCleared} ${rank}`, () => g.sfx.stamp(), g.reduceMotion)
    })
  }
}
