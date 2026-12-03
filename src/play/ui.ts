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
  private cardTimer = 0
  private readonly cps: number

  constructor(t: Strings) {
    this.t = t
    // Phone layouts hang notices and the radio off the bottom of the status plate.
    const st = $('status')
    new ResizeObserver(() => $('hud').style.setProperty('--sb', Math.round(st.getBoundingClientRect().bottom) + 'px')).observe(st)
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

  /** "Step 2 of 3 · Hang it" above the objective, or just "Objective". */
  step(text = this.t.objective) {
    const o = $('objStep')
    if (o.textContent !== text) o.textContent = text
  }

  private chainTimer = 0
  /** Correct moves in a row, beside the crosshair. 0 clears it, with a crack if there was one to lose. */
  chain(n: number) {
    const el = $('chain')
    if (n < 2) { if (el.textContent) { el.className = 'lost'; setTimeout(() => { if (el.className === 'lost') { el.textContent = ''; el.className = '' } }, 350) } return }
    el.textContent = '×' + n
    el.className = ''
    void el.offsetWidth
    el.className = n >= 5 ? 'hit hot' : 'hit'
    // It sits where the player reads, so it only stays for a moment.
    clearTimeout(this.chainTimer)
    this.chainTimer = window.setTimeout(() => el.classList.add('rest'), 1100)
  }

  /** Title card for a new step. It never takes control away. */
  stepCard(head: string, name: string, line: string, boss = false) {
    const el = $('stepCard')
    ;(el.children[0] as HTMLElement).textContent = head
    ;(el.children[1] as HTMLElement).textContent = name
    ;(el.children[2] as HTMLElement).textContent = line
    el.classList.toggle('boss', boss)
    el.hidden = true
    void el.offsetWidth // restart the CSS animation
    el.hidden = false
    clearTimeout(this.cardTimer)
    this.cardTimer = window.setTimeout(() => { el.hidden = true }, boss ? 5200 : 4200)
  }
  hideStepCard() { clearTimeout(this.cardTimer); $('stepCard').hidden = true }

  /**
   * Stamp a page: the stamp comes in, winds up, slams, rests for a beat and
   * lifts off the print. Print, jolt, ink specks and sound share one frame.
   */
  stampPage(page: HTMLElement, text: string, hit: () => void, still: boolean) {
    const print = h('div', { class: 'stamp', 'aria-hidden': 'true' }, text)
    page.append(print)
    if (still) return
    const press = h('div', { class: 'press', 'aria-hidden': 'true' }, h('i', {}), h('b', {}))
    page.append(press)
    print.style.visibility = 'hidden'
    const total = 1500, contact = 0.6
    press.animate([
      { transform: 'translate(300px, -90px) rotate(24deg)', opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: 'translate(10px, -26px) rotate(-5deg)', opacity: 1, offset: 0.38, easing: 'ease-in-out' },
      { transform: 'translate(18px, -50px) rotate(3deg)', offset: 0.53, easing: 'cubic-bezier(.7,0,1,.6)' },
      { transform: 'translate(0, 0) rotate(-9deg) scale(1.05, .86)', offset: contact, easing: 'linear' },
      { transform: 'translate(0, 0) rotate(-9deg) scale(1, 1)', offset: 0.69, easing: 'cubic-bezier(.5,0,.8,.4)' },
      { transform: 'translate(330px, -120px) rotate(20deg)', opacity: 1, offset: 0.98 },
      { transform: 'translate(330px, -120px) rotate(20deg)', opacity: 0 },
    ], { duration: total, delay: 350, fill: 'both' }).finished.then(() => press.remove(), () => {})
    setTimeout(() => {
      if (!print.isConnected) return // the page was closed first
      hit()
      print.style.visibility = ''
      // Wet ink is solid; it dries to the worn print.
      print.animate([{ opacity: 1, transform: 'rotate(-9deg) scale(1.07)' }, { opacity: 1, transform: 'rotate(-9deg) scale(1)', offset: 0.12 }, { opacity: 0.82, transform: 'rotate(-9deg)' }], { duration: 900, easing: 'ease-out' })
      page.animate([{ transform: 'none' }, { transform: 'translate(-3px, 7px) rotate(.35deg)' }, { transform: 'translate(2px, -3px)' }, { transform: 'none' }], { duration: 230, easing: 'ease-out' })
      const w = print.offsetWidth / 2, hh = print.offsetHeight / 2
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4, d = 26 + Math.random() * 46
        const s = h('span', { class: 'speck', 'aria-hidden': 'true' })
        s.style.left = print.offsetLeft + w + Math.cos(a) * w + 'px'; s.style.top = print.offsetTop + hh + Math.sin(a) * hh + 'px'
        page.append(s)
        s.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d * 0.7}px) scale(.3)`, opacity: 0 }], { duration: 380 + Math.random() * 220, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'both' }).finished.then(() => s.remove(), () => {})
      }
    }, 350 + total * contact)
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

  private orderKey = ''
  /** Open orders across the top: their stops, and how long they will still wait. Null hides the strip. */
  orders(list: { id: number; text: string; marks: { g: string; done: boolean }[]; left: number; here: boolean; busy: boolean; calm?: boolean }[] | null) {
    const el = $('orders')
    document.body.classList.toggle('orders', !!list)
    if (!list) { el.replaceChildren(); this.orderKey = ''; return }
    const key = list.map((o) => `${o.id}${o.here ? 'h' : ''}${o.busy ? 'b' : ''}${o.marks.filter((m) => m.done).length}${o.calm ? o.text : ''}`).join()
    if (key !== this.orderKey) {
      this.orderKey = key
      el.replaceChildren(...list.map((o) => h('div', { class: `order${o.here ? ' here' : ''}${o.busy ? ' busy' : ''}${o.calm ? ' calm' : ''}` },
        h('b', {}, ...o.marks.map((m) => h('i', m.done ? { class: 'done' } : {}, m.g))), h('span', {}, o.text), h('u', {}))))
    }
    list.forEach((o, i) => {
      const u = el.children[i]?.lastElementChild as HTMLElement | null
      if (u) u.style.transform = `scaleX(${Math.max(0, o.left).toFixed(3)})`
      el.children[i]?.classList.toggle('late', !o.calm && o.left < 0.25)
    })
  }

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
