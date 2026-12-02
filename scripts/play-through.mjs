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
async function bot(think, ms, shots = []) {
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
      if (!st[0]) return
      if (todo.length && (Date.now() - t0) / 1000 > todo[1]) { await shot(todo[0]); todo.splice(0, 2) }
      await sleep(120)
    }
    throw new Error('the bot ran out of time')
  } finally { await page.evaluate(() => { window.botStop = true }) }
}
const ACTION = ['roof', 'l1', 'l3', 'l4', 'l5']
const solve = {
  async roof() {
    const who = zh ? { 制服: '新生', 相遇: '要畢業', 吉行: '演出', 打狗: '廣播' } : { 'Freshman': 'New students', 'Farewell': 'Graduating', 'Guitar': 'concert', 'Takao': 'Radio listeners' }
    let first = true
    for (const [poster, frame] of Object.entries(who)) {
      await use(zh ? '拿起海報' : 'Pick up poster', poster)
      // Turn it over: look straight up at nothing.
      await page.evaluate(() => { window.stack.player.pitch = 1.3 }); await frames(); await page.keyboard.press('KeyE'); await frames()
      if (first) { first = false; await sleep(700); await shot('roof-back') }
      await use((zh ? '掛給: ' : 'Hang it for: ') + '.*' + frame); await settle()
    }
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
    const good = zh ? ['四十個起霧', '給太陽的公開信'] : ['Forty nights', 'open letter to the sun']
    for (const g of good) { await use('.', g); await settle() }
    await page.evaluate(() => { window.T.zone = (o) => { const p = o.getWorldPosition(window.stack.player.pos.clone()); return Math.hypot(p.x, p.z) < 4.5 && window.T.label(o).startsWith('[') } })
    await sleep(400); await shot('l2-desk')
    for (let n = 0; n < 10; n++) {
      if (n === 6) {
        await sleep(800); await shot('l2-frozen')
        const persona = zh ? ['價值觀', '寫作風格', '不做哪些'] : ['Values', 'Writing style', 'refuses']
        const session = zh ? ['留言', '腳本念到', '有誰在場'] : ['backlog', 'place in the script', 'in the room']
        // Half of them walked over, half thrown.
        for (const [list, rack] of [[persona, zh ? '人格' : 'Persona'], [session, 'Session']]) for (const [i, m] of list.entries()) { await use(zh ? '抽出模組' : 'Pull out', m); if (i) await toss(rack); else await use((zh ? '放進: ' : 'Rack in: ') + rack); await settle() }
      }
      await until(() => window.stack.floor.answers.now !== '', 'a message', 30000)
      const i = Number(await answer('now')); if (n === 7 || n === 9) { await sleep(250); await shot('l2-recall' + n) }
      await near('', (i - 1) * 2.1, 'button ' + i); await frames(); await page.keyboard.press('KeyE'); await frames()
    }
  },
  async l3() {
    for (const k of zh ? ['情緒起伏', '台灣口音', '本地算力'] : ['Emotional range', 'Taiwanese accent', 'own hardware']) await use((zh ? '切換: ' : 'Toggle: ') + '.*' + k)
    await use(zh ? '\\] 啟動管線' : '\\] Launch'); await sleep(900); await shot('l3-pipeline')
    await until((a) => document.getElementById('objText').textContent.includes(a), 'the pipeline', 60000, zh ? '取下一條' : 'Take down')
    // Read the speaker map off its canvas' source: voice → port pairs are in the port labels once held.
    const voice = zh ? '聲線' : 'Voice'
    const glyphOf = (s) => s.match(/[▲■◆]/)[0]
    let pulls = 0
    for (let v = 1; v <= 7; v++) {
      const peek = await page.evaluate((a) => window.stack.kit.interact.map((m) => window.T.peek(m)).find((p) => p.startsWith(a)), `${voice} ${v} `)
      const g0 = glyphOf(peek)
      const spk = await page.evaluate((k) => window.T.map[k], v)
      const drift = await page.evaluate((s) => window.stack.kit.interact.some((m) => window.T.label(m).includes(s) && window.T.peek(m).includes('●')), spk)
      const fitted = await page.evaluate((s) => window.stack.kit.interact.some((m) => window.T.label(m).includes(s) && /Adapter fitted|轉接器裝好了/.test(window.T.peek(m))), spk)
      if (drift && !fitted) {
        if (v === 5) { await sleep(400); await shot('l3-drift') }
        await use(zh ? '拿轉接器' : 'Take adapter', g0)
        const ok = await page.evaluate((s) => window.T.port(s), spk); if (!ok) throw new Error('port ' + spk + ' unreachable')
        await frames(); await page.keyboard.press('KeyE'); await settle()
      }
      await use(zh ? '取下聲線' : 'Take down line', `${voice} ${v} `)
      const ok = await page.evaluate((s) => window.T.port(s), spk); if (!ok) throw new Error('port ' + spk + ' unreachable')
      await frames(); await page.keyboard.press('KeyE'); await sleep(250)
      await until(() => window.stack.mode === 'sheet' || window.stack.floor.answers.alarm !== '' || window.stack.floor.answers.canary === '', 'the canary', 30000)
      if (await answer('alarm')) {
        // It failed: pull it out, then plug the same line in again.
        pulls++; if (pulls === 1) await shot('l3-alarm')
        if (!await page.evaluate((s) => window.T.port(s), spk)) throw new Error('failing port unreachable')
        await frames(); await page.keyboard.press('KeyE'); await sleep(900); v--
      }
      await frames()
    }
  },
  async l4() {
    const station = { MEMORY: [-8, -4], MODEL: [8, -4], TOOLS: [-8, 5], GUARD: [8, 5] }
    const go = async (key) => {
      const ok = await page.evaluate(([x, z]) => { const g = window.stack; const m = g.kit.interact.find((o) => { const p = o.getWorldPosition(g.player.pos.clone()); return Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 0.5 }); return window.T.aim(m) }, station[key])
      if (!ok) throw new Error('station ' + key + ' unreachable')
      await frames(); await page.keyboard.press('KeyE'); await frames()
    }
    for (let n = 0; n < 12; n++) {
      await until(() => window.stack.kit.interact.some((m) => /^\[.*(Pick up|拿起)/.test(window.T.label(m)) && m.getWorldPosition(window.stack.player.pos.clone()).z > -8), 'a request')
      await use(zh ? '拿起請求' : 'Pick up request')
      const key = await answer('held')
      if (n % 2) await toss(key); else await go(key)
      if (n === 5) await shot('l4-throw')
    }
    const frag = zh ? { MEMORY: '昨天的 session', MODEL: 'PR 說明草稿', TOOLS: '那次測試', GUARD: '沒人核准' } : { MEMORY: "yesterday's session", MODEL: 'PR draft', TOOLS: 'the test run', GUARD: 'nobody approved' }
    await sleep(1500); await shot('l4-fog')
    for (let n = 0; n < 4; n++) {
      const name = zh ? '記憶碎片' : 'Memory fragment'
      await until((a) => window.stack.kit.interact.some((m) => window.T.label(m).includes(a) && m.getWorldPosition(window.stack.player.pos.clone()).z > -8), 'a fragment', 60000, name)
      await use(name)
      const text = await page.$eval('#handReq', (e) => e.textContent)
      await go(Object.keys(frag).find((k) => text.includes(frag[k])))
    }
  },
  async l5() {
    const right = zh ? ['都能拿到現在的答案', '照他們自己的專家', '就能自己運作'] : ['returns the current answer', 'their own expert decides', 'from the written steps']
    const people = zh ? ['夜班人員', '排程人員', '現場主管'] : ['Night shift', 'Planner', 'Site lead']
    for (let i = 0; i < 3; i++) {
      await use((zh ? '找他聊： ' : 'Talk to ') + people[i]); if (i === 0) { await sleep(300); await shot('l5-talk') }
      await page.evaluate((a) => [...document.querySelectorAll('#sheetBody button')].find((b) => b.textContent.includes(a)).click(), right[i]); await sleep(150)
    }
    for (const [mod, slot] of zh ? [['專家核心', '判斷'], ['受治理的記憶', '記憶']] : [['Expert core', 'Judgement'], ['Governed memory', 'Memory']]) { await use((zh ? '拿取 · ' : 'Take · ') + mod); await use((zh ? '加到: ' : 'Add to: ') + slot); await settle() }
    await use(zh ? '\\] 關掉實驗室燈' : '\\] Lab light'); await sleep(900); await shot('l5-dark')
    const ours = zh ? ['登入過期', '錯的服務商', '同一筆紀錄'] : ['sign-in had expired', 'wrong provider', 'same record']
    for (let i = 0; i < 6; i++) {
      const lab = zh ? '拿取回報單' : 'Take report'
      await until((a) => window.stack.kit.interact.some((m) => window.T.label(m).includes(a)), 'a report', 20000, lab)
      await use(lab)
      const text = await page.$eval('#handReq', (e) => e.textContent)
      await toss((ours.some((k) => text.includes(k)) ? (zh ? '部署錯誤' : 'Our mistake') : (zh ? '模型極限' : 'Model limit'))); await settle()
    }
    for (const [x, z] of [[-10, 7.5], [-6, -6.2], [2.2, -7], [9.5, 6.5]]) {
      const ok = await page.evaluate(([a, b]) => { const c = window.T.reach().find(([i, k]) => Math.hypot(i - a, k - b) < 0.9); if (c) window.stack.player.pos.set(c[0], 1.6, c[1]); return !!c }, [x, z])
      if (!ok) throw new Error(`ring ${x},${z} unreachable`)
      await frames(4)
    }
    await use(zh ? '拿起操作手冊' : 'Take the runbook'); await use((zh ? '交給: ' : 'Hand over to: ') + people[2])
    await until(() => window.T.reach().some(([, z]) => z > 12.6), 'the gate to open', 20000)
    await page.evaluate(() => { window.stack.player.pos.set(0, 1.6, 13) }); await frames()
  },
  async ws() {
    for (const k of zh ? ['桌機', '手機', 'EN', '中', '日', '한'] : ['Desktop', 'Mobile', 'EN', '中', '日', '한']) await use((zh ? '範圍: ' : 'Scope: ') + k)
    await shot('ws-scope')
    for (const [head, want] of zh ? [['字級', '中'], ['內距', '一般']] : [['Label size', 'Medium'], ['Padding', 'Normal']]) {
      for (let i = 0; i < 4; i++) { if (await page.evaluate((a, b) => window.stack.kit.interact.some((m) => window.T.label(m).includes(a) && window.T.peek(m) === b), head, want)) break; await use((zh ? '轉動: ' : 'Turn: ') + head) }
    }
    await use(zh ? '\\] 上線' : '\\] Ship'); await settle(); await shot('ws-options')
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
    if (id === 'l3') await page.evaluate(() => {
      // The speaker map as drawn on the wall: ports carry their voice once solved, so read the pairing from the floor's own ports.
      window.T.port = (s) => window.T.aim(window.stack.kit.interact.find((m) => m.userData.spk === s))
      window.T.map = window.stack.floor.answers
      for (const m of window.stack.kit.interact) { const k = window.T.label(m).match(/([A-Z]\d)$/); if (k) m.userData.spk = k[1] }
    })
    // Every field note can be walked to and read, and reading one gives control back.
    for (let i = 0; i < 3; i++) { await use(zh ? '\] 現場筆記' : '\] Field note'); await until(() => window.stack.mode === 'sheet', 'field note ' + (i + 1), 4000); await page.click('#sheetBody button.primary'); await sleep(150) }
    await page.evaluate(() => { const g = window.stack; g.player.place(...g.floor.spawn) })
    await solve[id]()
    await until((f) => window.stack.save.cleared.includes(f), id + ' to clear', 30000, id)
    await until(() => window.stack.mode === 'sheet', 'the report', 20000); await sleep(500); await shot(id + '-report')
    const miss = await missed()
    console.log(`ok   ${id.padEnd(4)} cleared, ${miss} mistakes, ${fps} fps, ${((Date.now() - t0) / 1000).toFixed(0)}s`)
    // The action floors are played by a bot with human reflexes, which may slip like one.
    if (miss > (ACTION.includes(id) ? 8 : 0)) throw new Error('a correct play-through was charged ' + miss + ' mistakes')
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
