// Plays every floor of /play/ to the end in a real browser and fails if one
// cannot be finished. Needs the dev server: `npm run dev`, then
//   node scripts/play-through.mjs [--lang zh-tw] [--only l2,l5] [--oncall] [--shots dir]
//
// It plays the way a person would, minus the walking time: for each target it
// flood-fills the floor from the spawn point through the real colliders, stands
// on a reachable spot, aims the real crosshair, checks that the crosshair hits
// that target first, and presses E. A target behind a wall or out of reach
// therefore fails the run instead of passing by accident.
import puppeteer from 'puppeteer'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const LANG = arg('lang', 'en'), SHOTS = arg('shots', ''), URL_ = arg('url', 'http://localhost:5173')
const ONLY = arg('only', 'roof,l1,l2,l3,l4,l5,ws').split(',')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)) })
await page.setViewport({ width: 1280, height: 720 })
await page.evaluateOnNewDocument((oncall) => {
  if (oncall) localStorage.setItem('the-stack-save-v1', JSON.stringify({ v: 1, sound: true, music: true, oncall: true, cleared: [], rules: [], achs: [], heard: [], notes: [] }))
  // Text drawn past the edge of its canvas is cut off in the world.
  window.cut = new Set()
  const fill = CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText = function (t, x, y, w) {
    const m = this.measureText(t), tw = w ? Math.min(w, m.width) : m.width, l = this.textAlign === 'center' ? x - tw / 2 : this.textAlign === 'right' ? x - tw : x, T = this.getTransform()
    if (String(t).trim() && (l * T.a + T.e < -1 || (l + tw) * T.a + T.e > this.canvas.width + 1 || y * T.d + T.f > this.canvas.height + 1)) window.cut.add(String(t))
    return fill.apply(this, arguments)
  }
}, process.argv.includes('--oncall'))
await page.goto(`${URL_}/play/?lang=${LANG}`, { waitUntil: 'load' })
await page.waitForFunction(() => window.stack && !document.getElementById('title').hidden, { timeout: 30000 })
console.log('GPU:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' }))
await page.click('#bPlay')
await sleep(600)

await page.evaluate(() => {
  const g = window.stack
  const R = 0.4, S = 0.25
  window.T = {
    /** Cells reachable on foot from where the player stands. */
    reach() {
      const b = g.floor.bounds, cs = g.kit.colliders
      const free = (x, z) => x >= b.x0 + R && x <= b.x1 - R && z >= b.z0 + R && z <= b.z1 - R && !cs.some((c) => Math.hypot(x - Math.max(c.x0, Math.min(c.x1, x)), z - Math.max(c.z0, Math.min(c.z1, z))) < R - 0.02)
      const start = [Math.round(g.player.pos.x / S), Math.round(g.player.pos.z / S)]
      const seen = new Set([start.join()]), out = [], q = [start]
      while (q.length) {
        const [i, k] = q.pop()
        out.push([i * S, k * S])
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, k + c], id = n.join(); if (!seen.has(id) && free(n[0] * S, n[1] * S)) { seen.add(id); q.push(n) } }
      }
      return out
    },
    label: (m) => m.userData.target?.label() ?? '', peek: (m) => m.userData.target?.peek?.() ?? '',
    list() { return g.kit.interact.map((m) => `${this.label(m)} | ${this.peek(m)}`) },
    /** Stand somewhere reachable where the crosshair really lands on `mesh`. */
    aim(mesh) {
      g.kit.scene.updateMatrixWorld(true)
      const p = mesh.getWorldPosition(g.player.pos.clone())
      const cells = this.reach().map(([x, z]) => [x, z, Math.hypot(x - p.x, z - p.z)]).filter((c) => c[2] < 3.6 && c[2] > 0.3).sort((a, b) => Math.abs(a[2] - 1.9) - Math.abs(b[2] - 1.9))
      const keep = [g.player.pos.x, g.player.pos.z, g.player.yaw, g.player.pitch]
      for (const [x, z, d] of cells) {
        g.player.pos.set(x, 1.6, z)
        g.player.yaw = Math.atan2(-(p.x - x), -(p.z - z)); g.player.pitch = Math.atan2(p.y - 1.6, d)
        g.camera.position.set(x, 1.6, z); g.camera.rotation.set(g.player.pitch, g.player.yaw, 0); g.camera.updateMatrixWorld(true)
        g.ray.setFromCamera(g.center, g.camera)
        if (g.ray.intersectObjects(g.kit.interact, false)[0]?.object === mesh) return true
      }
      g.player.pos.set(keep[0], 1.6, keep[1]); g.player.yaw = keep[2]; g.player.pitch = keep[3]
      return false
    },
    find(src, flags, peekSrc) {
      const re = new RegExp(src, flags), pr = peekSrc ? new RegExp(peekSrc, flags) : null
      const all = g.kit.interact.filter((m) => re.test(this.label(m)) && (!pr || pr.test(this.peek(m))))
      const blocked = []
      for (const m of all) { if (this.aim(m)) return 'ok'; blocked.push(this.label(m)) }
      return all.length ? 'UNREACHABLE: ' + blocked.join(', ') : 'NOT FOUND'
    },
  }
})

const frames = (n = 3) => page.evaluate((k) => new Promise((r) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f() }), n)
const mode = () => page.evaluate(() => window.stack.mode)
async function use(label, peek) {
  const src = (r) => r instanceof RegExp ? r.source : r
  const res = await page.evaluate((a, b) => window.T.find(a, 'i', b), src(label), peek ? src(peek) : null)
  if (res !== 'ok') throw new Error(`${label}${peek ? ' / ' + peek : ''} → ${res}\n  available:\n  ${(await page.evaluate(() => window.T.list())).join('\n  ')}`)
  await frames()
  await page.keyboard.press('KeyE')
  await frames()
}
const until = async (fn, what, ms = 60000, ...args) => { try { await page.waitForFunction(fn, { timeout: ms, polling: 60 }, ...args) } catch { throw new Error('timed out waiting for ' + what) } }
const settle = () => sleep(650)
const objective = () => page.$eval('#objText', (e) => e.textContent)
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}-${LANG}.png` }) }
const missed = () => page.$eval('#statRow', (e) => Number(e.children[e.children.length - 2]?.querySelector('b')?.textContent ?? 0))

// The answers below are read from the same signs a player reads: labels, peeks and cards.
const zh = LANG === 'zh-tw'
const answer = (k) => page.evaluate((x) => window.stack.floor.answers[x], k)
const near = (label, x, what) => page.evaluate(([a, b]) => { const g = window.stack; const m = g.kit.interact.find((o) => window.T.label(o).includes(a) && Math.abs(o.getWorldPosition(g.player.pos.clone()).x - b) < 0.5 && (window.T.zone ?? (() => true))(o)); return !!m && window.T.aim(m) }, [label, x]).then((ok) => { if (!ok) throw new Error(what + ' unreachable') })
/** Throw what is in hand from where the player stands: aim at the receiver, check the prompt, press E. */
async function toss(name) {
  const ok = await page.evaluate((n) => {
    const g = window.stack, r = g.kit.throws.find((t) => t.name() === n); if (!r) return 'no receiver ' + n
    const d = r.pos.clone().sub(g.camera.position); g.player.yaw = Math.atan2(-d.x, -d.z); g.player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); return 'ok'
  }, name)
  if (ok !== 'ok') throw new Error(ok)
  await frames(4)
  const prompt = await page.$eval('#prompt', (e) => e.textContent)
  // Within arm's reach the same key places it instead.
  if (!prompt.includes(name) || !/Throw|丟到|Rack in|放進/.test(prompt)) throw new Error('throw prompt was "' + prompt + '" for ' + name)
  await page.keyboard.press('KeyE'); await frames()
}
/**
 * Play in real time with human limits: the view turns at most `TURN` degrees a
 * second, aim is off by a little, and every click needs `REACT` seconds on target.
 * `think` runs each frame in the page and says where to look and whether to click.
 */
const REACT = Number(arg('react', 0.28)), TURN = Number(arg('turn', 300))
async function bot(think, ms, shots = [], end = () => false) {
  await page.evaluate((src, react, turn) => {
    const g = window.stack
    const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
    const held = {}
    const hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; key(code, on) } }
    let want = null, on = 0, last = performance.now(), wob = 0
    window.B = {
      hold,
      tap: (code) => { key(code, true); key(code, false) },
      strafe: (d) => { hold('KeyA', d < 0); hold('KeyD', d > 0) },
      look: (x, y, z, click = false) => { want = { x, y, z, click } },
      say: {},
    }
    const think = new Function('return (' + src + ')')()
    const loop = (now) => {
      if (window.botStop) { for (const k of Object.keys(held)) hold(k, false); return }
      requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (g.mode !== 'play') return
      want = null; think()
      if (!want) return
      wob += dt
      const c = g.camera.position, dx = want.x - c.x, dy = want.y - c.y, dz = want.z - c.z
      let ya = Math.atan2(-dx, -dz) - g.player.yaw; ya = Math.atan2(Math.sin(ya), Math.cos(ya))
      const pa = Math.atan2(dy, Math.hypot(dx, dz)) - g.player.pitch, max = turn * Math.PI / 180 * dt, e = 0.012
      const ease = (d) => Math.sign(d) * Math.min(Math.abs(d) * Math.min(1, dt * 14), max)
      g.player.yaw += ease(ya + Math.sin(wob * 2.3) * e); g.player.pitch += ease(pa + Math.cos(wob * 1.9) * e)
      if (want.click && Math.hypot(ya, pa) < 0.05) { on += dt; if (on > react * (0.7 + Math.random() * 0.6)) { on = 0; window.B.tap('KeyE') } } else on = Math.max(0, on - dt)
    }
    window.botStop = false
    requestAnimationFrame(loop)
  }, think.toString(), REACT, TURN)
  const t0 = Date.now(), todo = [...shots]
  try {
    while (Date.now() - t0 < ms) {
      const st = await page.evaluate(() => [window.stack.floor.skippable?.(), Math.round(document.querySelector('#statRow') ? 1 : 0)])
      if (!st[0] || await page.evaluate(end)) return
      if (todo.length && (Date.now() - t0) / 1000 > todo[1]) { await shot(todo[0]); todo.splice(0, 2) }
      const snap = await page.evaluate(() => { const s = window.B?.snap; if (s) window.B.snap = ''; return s })
      if (snap) await shot(snap)
      await sleep(120)
    }
    throw new Error('the bot ran out of time ' + await page.evaluate(() => JSON.stringify({ p: window.stack.player.pos, y: window.stack.player.y, g: window.stack.player.grounded, v: window.stack.player.vel }) + window.stack.floor.answers?.field))
  } finally { await page.evaluate(() => { window.botStop = true }) }
}
const ACTION = ['roof', 'l1', 'l3', 'l4', 'l5']
const solve = {
  async roof() {
    await bot(() => {
      const g = window.stack, B = window.B, f = JSON.parse(g.floor.answers.field)
      if (f.held === 'draft') return B.look(g.player.pos.x, 1.2, 8, true)
      if (f.held) { const q = f.frames.find((x) => x.who === f.held); return B.look(q.x, q.y, q.z, Math.abs(q.x) < 5.6) }
      const s = f.sheets[0]
      if (s) B.look(s.x, s.y, s.z, true)
    }, 120000, ['roof-a', 0.4, 'roof-b', 2.2, 'roof-c', 4, 'roof-d', 6])
  },
  async l1() {
    await bot(() => {
      const g = window.stack, B = window.B, f = JSON.parse(g.floor.answers.field), me = g.player.pos
      if (f.boss) {
        const hot = f.shots.filter((s) => s.hot).sort((a, b) => b.z - a.z)[0]
        if (f.held) { if (f.boss.mode === 'open') return B.look(f.boss.x, 2.4, f.boss.z + 0.8, true); B.look(f.boss.x, 2.4, f.boss.z); return hot ? B.strafe(hot.x > me.x ? -1 : 1) : B.strafe(0) }
        B.strafe(0)
        if (hot && Math.hypot(hot.x - me.x, hot.z - me.z) < 9) return B.look(hot.x, hot.y, hot.z, true)
        const loose = f.shots.filter((s) => s.still).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]
        return loose ? B.look(loose.x, loose.y, loose.z, true) : B.look(f.boss.x, 2.4, f.boss.z)
      }
      B.strafe(0)
      const left = f.bots.filter((b) => b.z < me.z - 0.4).sort((a, b) => b.z - a.z), empty = left.find((b) => !b.closed && !b.real), shut = left.find((b) => b.closed)
      if (f.held) { if (empty) return B.look(empty.x, 1.4, empty.z, true); if (shut) return B.look(6.9, 0.6, me.z - 3, true); return B.look(0, 1.4, -8) }
      const t = shut && (!empty || shut.z > empty.z - 2) ? shut : empty
      if (!t) return B.look(0, 1.4, -10)
      if (t.closed) return B.look(t.x, 1.4, t.z, true)
      const loose = f.shots.filter((s) => s.still && s.z < me.z).sort((a, b) => b.z - a.z)[0]
      return loose ? B.look(loose.x, loose.y, loose.z, true) : shut ? B.look(shut.x, 1.4, shut.z, true) : 0
    }, 420000, ['l1-a', 14, 'l1-b', 45, 'l1-c', 125, 'l1-boss', 152, 'l1-boss2', 157, 'l1-boss3', 162, 'l1-boss4', 167])
  },
  async l2() {
    const look = async () => {
      for (const who of JSON.parse(await answer('clues'))) { await use(zh ? '\\] (聽|看)' : '\\] (Listen|Look at)', who.replace(/[()]/g, '.')); await sleep(60) }
    }
    const write = async (n) => {
      await page.keyboard.press('KeyN'); await until(() => window.stack.mode === 'sheet', 'the notebook', 4000)
      const slots = JSON.parse(await answer('pages'))[n]
      for (let k = 0; k < slots.length; k++) { await page.click(`[data-slot="${k}"]`); await page.click(`[data-w="${slots[k]}"]`) }
      await shot('l2-page' + (n + 1)); await page.click('.case button.primary')
      await until((k) => window.stack.floor.answers.solved === String(k), 'page ' + (n + 1), 4000, n + 1); await sleep(700)
    }
    for (let k = 0; k < 4; k++) { await page.keyboard.press('Digit' + (k + 1)); await sleep(900); await look(); await page.evaluate(() => { const g = window.stack; g.player.place(0, 3, 0) }); await sleep(250); await shot('l2-m' + k); await page.evaluate(() => { const g = window.stack; g.player.place(2.4, -0.2 + 2, -0.9) }); await sleep(250); await shot('l2-r' + k) }
    // A wrong page says how far off it is, and costs a mistake.
    await page.keyboard.press('KeyN'); await until(() => window.stack.mode === 'sheet', 'the notebook', 4000)
    for (const [k, w] of ['otto', 'wren', 'iris', 'marlow'].entries()) { await page.click(`[data-slot="${k}"]`); await page.click(`[data-w="${w}"]`) }
    await page.click('.case button.primary'); await sleep(200); await shot('l2-wrong')
    if (!/Two gaps|兩格/.test(await page.$eval('.said', (e) => e.textContent))) throw new Error('a wrong page was not answered')
    await page.click('.case .actions button:last-child'); await sleep(700)
    await write(0); await write(1); await look(); await write(2)
    await use(zh ? '重播一次' : 'Play the night again'); await page.evaluate(() => { window.stack.player.place(0, -4, 0) }); await sleep(5200); await shot('l2-finale')
  },
  async l3() {
    await bot(() => {
      const g = window.stack, B = window.B, f = JSON.parse(g.floor.answers.field), me = g.camera.position
      const dist = (q) => Math.hypot(q.x - me.x, q.y - me.y, q.z - me.z)
      B.hold('KeyW', false)
      if (f.held) {
        const p = f.ports.find((q) => q.mark === f.held.mark)
        const far = dist(p) > 23.5
        if (far && !f.air) B.look(0, me.y - 1, 0.5); else B.look(p.x, p.y, p.z, p.free && !f.swap)
        // Not a clear view from this ledge: walk off it.
        if (!p.free || (far && !f.air) || f.fall >= 0) B.hold('KeyW', true)
        return
      }
      const c = f.cores[0]
      if (!c) return
      if (dist(c) < 8 && c.free) return B.look(c.x, c.y, c.z, true)
      if (f.zip) { const n = f.rings.filter((r) => r.y > me.y + 3 && !r.weak).sort((a, b) => dist(a) - dist(b))[0]; return n ? B.look(n.x, n.y, n.z) : B.look(c.x, c.y, c.z) }
      // The highest ring in reach that is not above the voice; from a standstill any ring up.
      const up = f.rings.filter((r) => r.free && !r.weak && dist(r) < 15.5 && r.y > me.y + 0.8 && r.y < c.y - 0.5).sort((a, b) => b.y - a.y)[0]
      if (me.y > c.y + 3 && !f.air) { B.look(0, me.y - 1, 0.5); B.hold('KeyW', true); return }
      if (up) return B.look(up.x, up.y, up.z, true)
      B.look(0, me.y + 1, 0.5); if (!f.air) B.hold('KeyW', true)
    }, Number(arg('limit', 420)) * 1000, ['l3-a', 2, 'l3-b', 12, 'l3-c', 22, 'l3-d', 32, 'l3-e', 42, 'l3-f', 50, 'l3-g', 55, 'l3-h', 60, 'l3-i', 65, 'l3-j', 70])
  },
  async l4() {
    await bot(() => {
      const g = window.stack, B = window.B, f = JSON.parse(g.floor.answers.field), me = g.player.pos
      const st = (k) => f.st.find((q) => q.key === k), walk = (x, z, stop) => { const d = Math.hypot(x - me.x, z - me.z); B.hold('KeyW', d > stop); return d <= stop }
      B.hold('KeyW', false)
      if (f.held) {
        if (f.held.bad) { const q = st('GUARD'); return B.look(q.x, q.y, q.z, true) }
        if (!f.held.next) return B.look(0, 2.5, -11.4, true)
        const q = st(f.held.next); return B.look(q.x, q.y, q.z, !q.busy && !q.jam)
      }
      const jam = f.st.find((q) => q.jam)
      if (jam) { B.look(jam.x, jam.y, jam.z, walk(jam.x, jam.z, 1.9)); return }
      if (Math.hypot(me.x, me.z - 1) > 2.5 && !f.crates.length) { B.look(0, 1.6, 1); walk(0, 1, 1); return }
      const c = f.crates.filter((q) => q.bad || !q.next || !st(q.next).busy).sort((a, b) => a.left - b.left)[0] ?? f.crates[0]
      return c ? B.look(c.x, c.y, c.z, true) : B.look(0, 1.6, -6)
    }, 420000, ['l4-a', 12, 'l4-b', 50, 'l4-c', 95, 'l4-fog', 135])
  },
  async l5() {
    await bot(() => {
      const g = window.stack, B = window.B, f = JSON.parse(g.floor.answers.field), me = g.player.pos
      const col = (x) => Math.round(x / 3) + 8, row = (z) => Math.floor(z / 3) + 15, cx = (c) => (c - 8) * 3, cz = (r) => (r - 14) * 3 - 1.5
      const open = (c, r) => r > 14 ? r < 22 && c > 3 && c < 13 : f.grid[r]?.[c] === '.'
      const path = (x, z) => {
        const a = [col(me.x), row(me.z)], b = [col(x), row(z)], k = (q) => q[0] + q[1] * 100, from = new Map([[k(b), null]]), q = [b]
        for (let i = 0; i < q.length && !from.has(k(a)); i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [q[i][0] + dx, q[i][1] + dz]; if (open(...n) && !from.has(k(n))) { from.set(k(n), q[i]); q.push(n) } }
        return from.get(k(a))
      }
      const S = window.S ??= { t: 0, x: 0, z: 0, n: 0 }
      const stop = () => { B.hold('KeyW', false); B.hold('KeyC', false); B.hold('ShiftLeft', false) }
      if (f.dawn) return stop()
      const ed = Math.hypot(f.ear.x - me.x, f.ear.z - me.z)
      if (f.guess && f.guess.see && Math.hypot(f.guess.x - me.x, f.guess.z - me.z) < 9 && (S.g = (S.g ?? 0) + 1) === 50) B.snap = 'l5-guess'
      if (ed < 5 && !S.e && Math.abs(Math.atan2(Math.sin(Math.atan2(me.x - f.ear.x, me.z - f.ear.z) - g.player.yaw), Math.cos(Math.atan2(me.x - f.ear.x, me.z - f.ear.z) - g.player.yaw))) < 0.4) { S.e = 1; B.snap = 'l5-ear' }
      if (f.guess && f.guess.see && Math.hypot(f.guess.x - me.x, f.guess.z - me.z) < 17 && !(f.ear.hunt && ed < 6)) { stop(); return B.look(f.guess.x, f.guess.y, f.guess.z) }
      const d = (q) => Math.hypot(q.x - me.x, q.z - me.z)
      const loot = f.goals.filter((q) => q.id !== 'fuse' && (f.power || !q.deep) && f.weight + q.w <= 4).sort((a, b) => d(a) - d(b))
      const home = f.weight >= 3 || (f.weight && f.table + f.weight >= 6) || (!loot.length && f.weight)
      const goal = f.table >= 5 ? f.bell : home ? f.hut : f.fuse === 'have' ? f.breaker : f.sacks[0] ?? (f.fuse === 'out' ? f.goals.find((q) => q.id === 'fuse') : loot[0])
      if (!goal) return stop()
      // Keep out of the way of the one that listens.
      if (ed < (f.ear.hunt ? 8 : 4.5) && me.z < -1) {
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [col(me.x) + a, row(me.z) + b]).filter((n) => open(...n)).sort((a, b) => Math.hypot(cx(b[0]) - f.ear.x, cz(b[1]) - f.ear.z) - Math.hypot(cx(a[0]) - f.ear.x, cz(a[1]) - f.ear.z))
        B.hold('KeyC', !f.ear.hunt); B.hold('ShiftLeft', !!f.ear.hunt); B.hold('KeyW', true)
        if (opts[0]) return B.look(cx(opts[0][0]), 1.4, cz(opts[0][1]))
      }
      B.hold('ShiftLeft', false); B.hold('KeyC', ed < 9 && me.z < -1)
      if (d(goal) < 2.6) { B.hold('KeyW', d(goal) > 1.7); return B.look(goal.x, goal.y, goal.z, true) }
      const n = path(goal.x, goal.z)
      B.hold('KeyW', true)
      if (!n || d(goal) < 3.4) return B.look(goal.x, 1.4, goal.z)
      B.look(cx(n[0]), 1.4, n[1] > 14 ? cz(n[1]) : cz(n[1]))
    }, Number(arg('limit', 540)) * 1000, ['l5-a', 1, 'l5-b', 5, 'l5-c', 9, 'l5-d', 14, 'l5-e', 20, 'l5-f', 28, 'l5-g', 40, 'l5-h', 55, 'l5-i', 70, 'l5-j', 85, 'l5-k', 100, 'l5-l', 120], () => JSON.parse(window.stack.floor.answers.field).dawn)
    await sleep(6000); await shot('l5-dawn')
    const asks = JSON.parse(await answer('field')).asks
    for (let k = 0; k < 3; k++) { await use((zh ? '找他聊： ' : 'Talk to ') + (zh ? ['夜班人員', '排程人員', '現場主管'] : ['Night shift', 'Planner', 'Site lead'])[k]); await sleep(250); if (!k) await shot('l5-ask'); await page.click(`[data-w="${asks[k]}"]`); await sleep(600) }
    await page.evaluate(() => { window.stack.player.place(0, 14, 0) }); await sleep(2600); await shot('l5-end')
  },
  async ws() {
    for (let k = 0; k < 4; k++) {
      await page.evaluate(() => { const g = window.stack, s = JSON.parse(g.floor.answers.spot); g.player.place(s.eye.x * 0.3, s.eye.z * 0.3 + 1, s.yaw + 0.5) }); await sleep(500); await shot('ws-off' + k)
      // Walk the last stretch in: the spot has to be reachable and the eye height possible.
      const low = await page.evaluate(() => { const g = window.stack, s = JSON.parse(g.floor.answers.spot), up = s.eye.y > 2; g.player.place(s.eye.x, s.eye.z, s.yaw); g.player.pitch = s.pitch; if (up) { g.player.y = 1.6; g.player.grounded = false } return s.eye.y < 1.2 })
      if (low) await page.keyboard.down('KeyC')
      await until(() => JSON.parse(window.stack.floor.answers.spot).aligned, 'page ' + k + ' to line up', 4000); await sleep(400); await shot('ws-on' + k)
      await page.keyboard.press('KeyE'); if (low) await page.keyboard.up('KeyC')
      await until((n) => JSON.parse(window.stack.floor.answers.spot).at === n, 'page ' + k + ' to be signed off', 6000, k + 1)
    }
    await page.evaluate(() => window.stack.player.place(0, 2, 0)); await sleep(500); await shot('ws-options')
    await use(zh ? '選擇: 點陣' : 'Choose: Dot field')
  },
}

let failed = 0
for (const id of ONLY) {
  const t0 = Date.now()
  try {
    await page.evaluate((f) => { const g = window.stack; g.ui.sheet(null); g.mode = 'play'; return g.goto(f) }, id)
    await until(() => window.stack.mode === 'sheet', 'the briefing'); await sleep(700); await shot(id + '-brief')
    await page.click('#sheetBody button.primary'); await sleep(1100)
    const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(f) : r(Math.round(n / 1.5)) }; f() }))
    await shot(id + '-start')
    // Every field note can be walked to and read, and reading one gives control back.
    for (let i = 0; i < 3; i++) { await use(zh ? '\] 現場筆記' : '\] Field note'); await until(() => window.stack.mode === 'sheet', 'field note ' + (i + 1), 4000); await page.click('#sheetBody button.primary'); await sleep(150) }
    await page.evaluate(() => { const g = window.stack; g.player.place(...g.floor.spawn) })
    await solve[id]()
    await until((f) => window.stack.save.cleared.includes(f), id + ' to clear', 30000, id)
    await until(() => window.stack.mode === 'sheet', 'the report', 20000); await sleep(500); await shot(id + '-report')
    const miss = await missed()
    console.log(`ok   ${id.padEnd(4)} cleared, ${miss} mistakes, ${fps} fps, ${((Date.now() - t0) / 1000).toFixed(0)}s`)
    // The action floors are played by a bot with human reflexes, which may slip like one.
    if (miss > (ACTION.includes(id) ? 8 : id === 'l2' ? 1 : 0)) throw new Error('a correct play-through was charged ' + miss + ' mistakes')
  } catch (e) {
    failed++
    console.log(`FAIL ${id.padEnd(4)} [${await mode()}] objective: "${await objective()}"\n  ${e.message}`)
    await shot(id + '-FAIL')
  }
}
const cut = await page.evaluate(() => [...window.cut])
if (cut.length) errors.push('text cut off on a board: ' + cut.join(' | '))
console.log(errors.length ? 'page errors:\n' + [...new Set(errors)].join('\n') : 'no page errors')
await browser.close()
process.exit(failed || errors.length ? 1 : 0)
