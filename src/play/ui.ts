import type { FloorId, Strings } from './i18n'
import { MAIN_FLOORS, allCleared } from './floors/contracts'

// DOM side of the game: HUD, toasts, Wayne's radio and overlay sheets.
// Every string goes in through textContent; nothing is parsed as HTML.

type Child = Node | string | null | undefined | false
export function h(tag: string, attrs: Record<string, string> = {}, ...kids: Child[]) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v
    else el.setAttribute(k, v)
  }
  for (const k of kids) if (k) el.append(k)
  return el
}
export function button(label: string, onClick: () => void, cls = '') {
  const b = h('button', { type: 'button', class: cls }, label) as HTMLButtonElement
  b.addEventListener('click', (e) => { e.stopPropagation(); onClick() })
  return b
}

const $ = (id: string) => document.getElementById(id) as HTMLElement

export class UI {
  private t: Strings
  private radioQueue: string[] = []
  private radioTimer = 0
  private radioShown = 0
  private radioLine = ''
  private readonly cps: number

  constructor(t: Strings) {
    this.t = t
    this.cps = t.htmlLang === 'en' ? 42 : 20
    document.querySelectorAll<HTMLElement>('.sheet').forEach((s) => { s.dataset.manual = t.manual })
    document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => {
      const v = (t as unknown as Record<string, unknown>)[el.dataset.t ?? '']
      if (typeof v === 'string') el.textContent = v
    })
  }

  hud(show: boolean) { $('hud').hidden = !show }

  /** "L4 · Deploy Bay" → badge "L4" + name; floors without a code get a diamond. */
  floor(title: string) {
    const [code, ...rest] = title.split(' · ')
    const hasCode = rest.length > 0
    $('floorCode').textContent = hasCode ? code : '◆'
    $('floorTitle').textContent = hasCode ? rest.join(' · ') : title
  }

  stats(items: [string, string][]) {
    const row = $('statRow'); row.replaceChildren()
    for (const [k, v] of items) row.append(h('span', {}, k + ' ', h('b', {}, v)))
  }

  steps(results: (boolean | undefined)[] | null, total = 0) {
    const el = $('steps'); el.replaceChildren()
    if (!results) return
    for (let i = 0; i < total; i++) {
      const r = results[i]
      el.append(h('i', r === true ? { class: 'ok' } : r === false ? { class: 'bad' } : {}))
    }
  }

  objective(text: string) {
    const o = $('objText')
    if (o.textContent !== text) o.textContent = text
  }

  rail(here: FloorId | 'lobby', cleared: FloorId[]) {
    const el = $('rail'); el.replaceChildren()
    const stops: FloorId[] = allCleared(cleared) || here === 'ws' ? [...MAIN_FLOORS, 'ws'] : MAIN_FLOORS
    for (const f of stops) {
      const cls = f === here ? 'here' : cleared.includes(f) ? 'done' : ''
      const [code, name] = this.t.floors[f].split(' · ')
      el.append(h('div', { class: 'stop ' + cls },
        h('i', { class: 'node' }),
        h('b', {}, code),
        h('span', {}, name),
        f === here ? h('em', {}, '◀ ' + this.t.you) : cleared.includes(f) ? h('em', {}, '✓') : null))
    }
  }

  skipButton(show: boolean) { $('bSkip').hidden = !show }

  clickHint(show: boolean) {
    const el = $('clickHint')
    if (el.hidden === show) el.hidden = !show
  }

  target(label: string | null, peek: string) {
    $('crosshair').classList.toggle('on', !!label)
    const p = $('prompt')
    p.hidden = !label
    if (label && p.dataset.v !== label) {
      // "[Click] Pick up" renders as a key cap followed by the action.
      p.dataset.v = label
      const m = /^\[(.+?)\]\s*(.*)$/.exec(label)
      p.replaceChildren(...(m ? [h('kbd', {}, m[1]), h('span', {}, m[2])] : [h('span', {}, label)]))
    }
    const pk = $('peek')
    if (pk.textContent !== peek) pk.textContent = peek
  }

  hand(text: string | null, head = this.t.inHand, hint = this.t.inHandHint) {
    $('hand').hidden = !text
    document.body.classList.toggle('holding', !!text)
    if (!text) return
    $('handReq').textContent = text
    $('handHead').textContent = head
    $('handMeta').textContent = hint
  }

  /** Viewfinder frame while a floor has the evidence camera out. */
  viewfinder(on: boolean) { document.body.classList.toggle('camera', on) }

  toast(head: string, body: string, kind: '' | 'bad' | 'ach' = '') {
    const box = $('toasts')
    const key = head + '\n' + body
    // The same notice already showing is not stacked again.
    if (Array.from(box.children).some((c) => (c as HTMLElement).dataset.key === key)) return
    const el = h('div', { class: 'toast frame ' + kind }, h('div', { class: 'bar' }, head), h('div', { class: 'body' }, body))
    el.dataset.key = key
    box.prepend(el)
    while (box.children.length > 4) box.lastChild?.remove()
    setTimeout(() => el.remove(), kind === 'ach' ? 4200 : 3600)
  }

  /** Queue lines on Wayne's radio. */
  say(lines: string[]) {
    // A line already on air or waiting is not queued again (repeated clicks must not stack it).
    for (const l of lines) if (l !== this.radioLine && !this.radioQueue.includes(l)) this.radioQueue.push(l)
  }

  radioBusy() { return this.radioLine !== '' || this.radioQueue.length > 0 }

  clearRadio() {
    this.radioQueue = []; this.radioLine = ''; $('radio').hidden = true
  }

  /** Returns true when a new line starts (for the radio blip). */
  updateRadio(dt: number): boolean {
    const box = $('radio'), txt = $('radioText')
    if (!this.radioLine) {
      const next = this.radioQueue.shift()
      if (!next) { box.hidden = true; return false }
      this.radioLine = next; this.radioShown = 0; this.radioTimer = 0
      box.hidden = false
      txt.textContent = ''
      return true
    }
    if (this.radioShown < this.radioLine.length) {
      this.radioShown = Math.min(this.radioLine.length, this.radioShown + dt * this.cps)
      txt.textContent = this.radioLine.slice(0, Math.floor(this.radioShown))
    } else {
      this.radioTimer += dt
      if (this.radioTimer > Math.max(2.6, this.radioLine.length / this.cps * 0.9)) this.radioLine = ''
    }
    return false
  }

  sheet(build: ((root: HTMLElement) => void) | null) {
    const ov = $('sheet'), body = $('sheetBody')
    if (!build) { ov.hidden = true; body.replaceChildren(); return }
    body.replaceChildren()
    build(body)
    // Every page's running head says Esc closes it.
    const head = body.firstElementChild
    if (head?.classList.contains('label')) head.append(h('span', { class: 'esc' }, this.t.escHint))
    ov.hidden = false
    ov.scrollTop = 0
    const first = body.querySelector<HTMLElement>('button.primary, button')
    // preventScroll: focusing the action at the bottom must not scroll a long page past its top.
    setTimeout(() => first?.focus({ preventScroll: true }), 30)
  }

  fade(on: boolean) { $('fade').classList.toggle('on', on) }
}
