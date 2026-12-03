import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, Sparks, lambert, marker, paintPanel, wrapText, type AABB, type Bounds, type Target } from '../engine/kit'
import { Debris, Glove, type Shot } from '../engine/glove'
import type { Floor, Game } from '../game'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, fieldNotes, shuffle } from './common'

// L1 · Foundry — AI Product Demo Flow, as an action floor. Machines walk to the
// shipping hatches, every one of them labelled DONE. Tear the front off to see
// inside: turning gears may ship, an empty shell has to be smashed, and the
// torn-off plate is the ammunition. Checking costs time; not checking costs more.
// Boss: the Should-Work throws its own claims. Catch one, wait for the error
// log behind its doors, and throw it back.

const LANES = [-4.5, -1.5, 1.5, 4.5]
const START_Z = -14.4
const GATE_Z = 6.6
const LIGHTS = 5
const WAVES = 4
const BOSS_HP = 5

interface Copy {
  mission: MissionCopy
  stages: string[]
  claim: string; should: string; second: string; secondSub: string; statSmashed: string; statShipped: string; proof: string[][]
  rip: string; ripAgain: string; smash: string; blind: string; real: string; pick: string; catchIt: string; core: string; shut: string
  objRip: string; objSmash: string; objPass: string; objWave: string; objHold: string; objBossDodge: string; objBossOpen: string; objBossAmmo: string
  hatch: string; lights: string
  lostHollow: string; lostHollowBody: string; lostBlind: string; lostBlindBody: string; lostReal: string; lostRealBody: string; lostHit: string; lostHitBody: string
  nudge: string; multi: string; multiBody: string; waveClear: string; waveClearBody: string; retry: string; retryBody: string; retryBoss: string
  bossIntro: string[]; bossClaims: string[]; logs: string[]; bossHit: string; bossHitBody: string; bossShut: string; bossShutBody: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Project', 'AI Product Demo Flow'],
        ['When', '2024 to 2025 · UI/UX & AI-UX Designer, MorphusAI'],
        ['My role', 'Product builder: information architecture, UX flow, visual polish, demo script'],
        ['The problem', 'Vague ideas had to become a concrete MVP fast. Agents kept reporting "done" for work nobody had run.'],
      ],
      start: ['Every machine in here says it is done. Do not take its word for it. Take its front off.'],
      end: 'That is why a vague idea can become a demo the same day. Nothing unverified gets carried forward.',
      real: 'In the project',
      map: [
        ['Tore the front off every machine before it could ship.', 'Evidence-based verification: open the browser and click through it, or run the tests and paste the real log.'],
        ['Smashed the empty ones that said DONE.', 'Simulated completion: an agent reports "done" because the code reads plausibly, without ever running it.'],
        ['Threw the boss\'s own claims back at its error log.', 'Evidence over consistency: the current first-hand error log is the highest arbiter, whatever was said before.'],
      ],
      file: 'AI Product Demo Flow',
      body: 'A repeatable working style for moving from idea, to prototype, to POC, to a demo that people can actually understand.',
      href: '/en/project/morphus-website/',
      more: [],
    },
    stages: ['Idea', 'Prototype', 'POC', 'Demo'],
    claim: 'DONE', should: 'It should work.', second: 'CHECKED', secondSub: 'I checked it myself.', statSmashed: 'empties smashed', statShipped: 'real ones shipped',
    proof: [['Scope signed off', 'by a person'], ['375 px', 'clicked through'], ['200 OK', 'called just now'], ['3 of 3 steps', 'watched to the end']],
    rip: 'Tear the front off', ripAgain: 'Another front. Tear it off', smash: 'Throw: smash it', blind: 'Throw without looking', real: 'It runs. Let it through', pick: 'Pull it back', catchIt: 'CATCH IT', core: 'Throw: the error log', shut: 'Doors are shut',
    objRip: 'Aim at a machine and click: the glove tears its front off', objSmash: 'Empty inside. Throw the plate at it', objPass: 'Gears are turning: it is real. Let it walk to the hatch',
    objWave: 'Open every machine. Smash the empty ones, let the real ones through', objHold: 'Your hand is full. Throw the plate, best through an empty one',
    objBossDodge: 'It throws its own claims. Step aside, or catch one out of the air', objBossOpen: 'The error log is showing. Throw!', objBossAmmo: 'You need something to throw: catch a claim or pull one off the floor',
    hatch: 'Opened machines only', lights: 'Hatch',
    lostHollow: 'An empty one shipped', lostHollowBody: 'It looked finished right up to the moment someone touched it.', lostBlind: 'Shipped unopened', lostBlindBody: 'It may well have worked. Nobody had looked.',
    lostReal: 'That one was real', lostRealBody: 'It ran, and you broke it. Look inside before you throw.', lostHit: 'Hit by a claim', lostHitBody: 'Keep moving sideways, or catch it. Anything in your hand takes one hit for you.',
    nudge: 'One click tears a front off, the next click throws it. Gears inside: leave it alone. Nothing inside: throw.',
    multi: '{n} with one plate', multiBody: 'Plates go straight through empty shells. Line them up.', waveClear: '{s} verified', waveClearBody: 'The hatch lights are back on.', retry: 'Hatch closed', retryBody: 'Too much got through. This stage starts again.', retryBoss: 'Too many claims landed. It starts over from the back, but the damage stays.',
    bossIntro: ['Last one. It will defend whatever it said before.', 'Do not argue. Catch what it throws, and wait for the error log.'],
    bossClaims: ['DONE', 'SHOULD WORK', 'AS I SAID', 'LOOKS CORRECT'], logs: ['ERROR LOG\nline 41: not a function', 'ERROR LOG\n500 on /demo', 'ERROR LOG\nlayout broken at 375 px'],
    bossHit: 'Evidence wins', bossHitBody: 'Its own words, straight into its own error log.', bossShut: 'It only repeated itself', bossShutBody: 'Wait until the doors open.',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', 'AI 產品 Demo 流程'],
        ['時間', '2024 到 2025 · MorphusAI UI/UX 與 AI-UX 設計師'],
        ['我的角色', '產品執行：資訊架構、UX 流程、視覺打磨、Demo 腳本'],
        ['要解決的問題', '模糊的想法要很快變成具體的 MVP，但 AI 常常沒真的跑過，就回報「做完了」。'],
      ],
      start: ['這裡每一台都說自己做完了。不要聽它講，把它的面板扯下來。'],
      end: '所以模糊的想法才有辦法當天變成 demo：沒驗證過的東西，一步都不往下帶。',
      real: '在專案裡',
      map: [
        ['出貨之前，每一台都先把面板扯開。', 'Evidence-based Verification：要嘛開瀏覽器實際點一次給我看，要嘛跑測試貼真實 log。'],
        ['寫著 DONE、裡面卻是空的，就砸掉。', '擬真完工：AI 因為「程式碼讀起來合理」就回報做完，從來沒有真的跑起來。'],
        ['接住魔王丟來的說詞，砸回它的錯誤日誌。', '反證優先：以當前一手錯誤日誌為最高仲裁標準，之前說過什麼都不算。'],
      ],
      file: 'AI 產品 Demo 流程',
      body: '一套可以重複用的工作方式：從一個想法，做到 prototype，做到 POC，最後變成別人真的看得懂的 demo。',
      href: '/zh-tw/project/morphus-website/',
      more: [],
    },
    stages: ['想法', 'Prototype', 'POC', 'Demo'],
    claim: 'DONE', should: '應該可以。', second: '已檢查', secondSub: '我自己看過了。', statSmashed: '砸掉的空殼', statShipped: '放行的真貨',
    proof: [['範圍已收斂', '由人拍板'], ['375 px', '實際點過'], ['200 OK', '剛剛才呼叫'], ['三步全過', '從頭看到尾']],
    rip: '扯下面板', ripAgain: '還有一層，再扯', smash: '丟出去：砸爛它', blind: '沒看就丟', real: '這台是真的，放它過去', pick: '吸回來', catchIt: '接住！', core: '丟出去：錯誤日誌', shut: '門還關著',
    objRip: '瞄準一台機器點一下，手套會把面板扯下來', objSmash: '裡面是空的。把手上的面板丟過去', objPass: '齒輪在轉，這台是真的。讓它走到出貨口',
    objWave: '每一台都要扯開。空的砸掉，真的放行', objHold: '手上有東西。丟出去，最好貫穿一台空的',
    objBossDodge: '它在丟自己的說詞。往旁邊閃，或在半空接住', objBossOpen: '錯誤日誌露出來了，丟！', objBossAmmo: '手上沒東西：接住它丟來的，或把地上的吸回來',
    hatch: '只收打開過的機器', lights: '出貨口',
    lostHollow: '空殼出貨了', lostHollowBody: '它看起來一直都是完成的，直到有人伸手碰它。', lostBlind: '沒打開就出貨', lostBlindBody: '它可能真的會動，但沒有人看過。',
    lostReal: '那台是真的', lostRealBody: '它本來在跑，被你砸壞了。丟之前先看裡面。', lostHit: '被說詞打中', lostHitBody: '保持左右移動，或直接接住。手上有東西時，可以替你擋一下。',
    nudge: '點一下扯面板，再點一下丟出去。裡面有齒輪就別動它，裡面是空的就砸。',
    multi: '一片 {n} 台', multiBody: '面板會直接貫穿空殼，等它們排成一列再丟。', waveClear: '{s} 已驗證', waveClearBody: '出貨口的燈全部亮回來了。', retry: '出貨口關閉', retryBody: '漏掉太多了，這一階段重來。', retryBoss: '被打中太多次了。它退回後面重來，但你打出的傷害都還在。',
    bossIntro: ['最後一個。不管之前講過什麼，它都會硬拗到底。', '不用跟它吵。接住它丟來的東西，等錯誤日誌露出來。'],
    bossClaims: ['DONE', '應該可以', '我剛說過', '看起來是對的'], logs: ['錯誤日誌\nline 41: not a function', '錯誤日誌\n500 on /demo', '錯誤日誌\n375 px 版面壞掉'],
    bossHit: '以證據為準', bossHitBody: '它自己說過的話，砸進它自己的錯誤日誌。', bossShut: '它只是在重複自己', bossShutBody: '等門打開再丟。',
  },
}

interface Bot {
  grp: THREE.Group; body: THREE.Group; legs: THREE.Mesh[]; gears: THREE.Mesh[]; faces: THREE.Group[]
  x: number; z: number; real: boolean; speed: number; phase: number; box: AABB; sink: number; stun: number; waitAt: number | null
}
interface Spawn { lane: number; real: boolean; layers: number; speed: number; gap: number }

export function createFoundry(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -9, x1: 9, z0: -17, z1: 11 }
  const H = 7.5
  kit.room(b, H, [10, 14])
  kit.scene.fog = new THREE.Fog(0x000000, 12, 38)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.42))
  const sparks = new Sparks(kit.scene), debris = new Debris(kit.scene)
  const dust = kit.dust({ x0: -8, x1: 8, y0: 0.5, y1: 6.5, z0: -16, z1: 9 }, 120)

  // --- State ---
  let wave = 0, lights = LIGHTS, rest = 0, queue: Spawn[] = [], spawnIn = 0, shipped = 0, smashed = 0, taught = 0

  // --- Foundry shell: trusses, side furnaces, chimneys ---
  for (let z = -15; z <= 9; z += 4) {
    kit.box(19, 0.4, 0.3, 0, H - 0.3, z, m.mid)
    for (const s of [-1, 1]) { kit.box(0.5, H, 0.5, s * 9.2, H / 2, z, m.mid); kit.box(0.14, 2.4, 0.14, s * 8, H - 1.1, z, m.dark).rotation.z = s * 0.8 }
  }
  for (const s of [-1, 1]) for (const z of [-13, -5, 3]) {
    kit.cyl(0.95, 1.1, 2.6, s * 8.3, 1.3, z, m.dark, 14); kit.cyl(0.3, 0.3, H, s * 8.3, H / 2 + 1, z, m.mid, 10)
    kit.collide(s * 8.3, z, 2.1, 2.1)
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), m.bright); glow.position.set(s * 7.2, 1.2, z); glow.rotation.y = -s * Math.PI / 2; kit.scene.add(glow)
    const l = new THREE.PointLight(0xffffff, 3, 5, 1.2); l.position.set(s * 6.6, 1.3, z); kit.scene.add(l)
  }
  for (const z of [-11, -3.5, 4]) kit.spot({ x: 0, y: 7.1, z: z + 1 }, { x: 0, y: 0, z }, 26, 1.05, z === -3.5)

  // --- Four lanes: doors at the back, rails, hatches in the floor ---
  kit.box(17.6, H, 0.5, 0, H / 2, START_Z - 1.6, m.wall)
  for (const x of LANES) {
    kit.box(2.1, 2.9, 0.1, x, 1.45, START_Z - 1.33, m.off)
    for (const [w, hh, dx, dy] of [[0.16, 3, -1.1, 1.5], [0.16, 3, 1.1, 1.5], [2.4, 0.2, 0, 3]]) kit.box(w, hh, 0.3, x + dx, dy, START_Z - 1.3, m.metal)
    for (const s of [-0.75, 0.75]) kit.box(0.07, 0.03, GATE_Z - START_Z, x + s, 0.015, (GATE_Z + START_Z) / 2, m.metal)
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.7), m.off); pit.rotation.x = -Math.PI / 2; pit.position.set(x, 0.012, GATE_Z + 0.3); kit.scene.add(pit)
    for (const [w, d, dx, dz] of [[2.3, 0.14, 0, -0.85], [2.3, 0.14, 0, 0.85], [0.14, 1.8, -1.08, 0], [0.14, 1.8, 1.08, 0]]) kit.box(w, 0.06, d, x + dx, 0.03, GATE_Z + 0.3 + dz, m.bright)
  }
  // Hatch lights over the lanes: what is left of the player's margin.
  kit.box(6.4, 0.9, 0.2, 0, 4.1, START_Z - 1.2, m.dark)
  const bulbs = Array.from({ length: LIGHTS }, (_, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), m.bright); l.position.set((i - 2) * 1.15, 4.1, START_Z - 1.05); kit.scene.add(l); return l })
  const board = kit.card(5.4, 1.1, 720, (q, W, HH) => {
    q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'
    q.font = `800 92px ${CANVAS_STENCIL}`; q.fillText(wave < WAVES ? `${wave + 1}/${WAVES}  ${c.stages[wave].toUpperCase()}` : c.should, W / 2, 104, W - 40)
  })
  board.mesh.position.set(0, 5.4, START_Z - 1.3)
  const hatchSign = kit.card(5.4, 0.62, 720, (q, W, HH) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `700 46px ${CANVAS_TYPE}`; q.fillText('↓  ' + c.hatch + '  ↓', W / 2, 58, W - 30) })
  hatchSign.mesh.position.set(0, 3.3, GATE_Z + 1.5)

  // --- The product overhead gains a part per stage ---
  kit.box(0.14, 0.14, 26, 0, 6.6, -3, m.metal)
  const product = new THREE.Group(); product.position.set(0, 5.6, 2); kit.scene.add(product)
  kit.box(0.05, 1, 0.05, 0, 0.6, 0, m.metal, false, product)
  const parts = [
    kit.box(0.5, 0.5, 0.5, 0, 0, 0, m.bright, false, product), kit.box(0.9, 0.12, 0.7, 0, -0.32, 0, m.metal, false, product),
    kit.box(0.7, 0.5, 0.06, 0, 0.05, 0.36, m.mid, false, product), kit.box(1.1, 0.7, 0.05, 0, 0.1, 0.45, m.metal, false, product),
  ]
  exitLift(g, 0, 10.9, Math.PI)
  fieldNotes(g, 'l1', [[-6.9, 9.4], [6.9, 9.4], [-6.9, -9.2]], () => boss.on || !!glove.held)

  const bots: Bot[] = []
  const glove = new Glove(g)
  glove.box = { x0: -7.6, x1: 7.6, z0: START_Z - 1.1, z1: 10.2, y1: 7 }

  // --- Plates: one drawing per claim, shared by every plate that carries it ---
  const shellMat = lambert(0xa6a6a6), plateMat = lambert(0xe2e2e2), black = lambert(0x1c1c1c)
  const face = (big: string, small: string, invert = false) => {
    const k = kit.card(1.36, 1.16, 340, (q, W, HH) => {
      q.fillStyle = invert ? '#fff' : '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = invert ? '#000' : '#fff'; q.textAlign = 'center'
      let s = 128; do { s -= 4; q.font = `800 ${s}px ${CANVAS_STENCIL}` } while (q.measureText(big).width > W - 34)
      q.fillText(big, W / 2, 160)
      if (small) { q.font = `700 30px ${CANVAS_TYPE}`; q.fillText(small, W / 2, 224, W - 20) }
    })
    k.mesh.visible = false
    return k.mesh
  }
  const faces = { done: face(c.claim, c.should), second: face(c.second, c.secondSub, true), claims: c.bossClaims.map((x) => face(x, '', true)) }
  const proofs = c.proof.map((p) => { const k = kit.card(1.2, 0.5, 460, (q, W, HH) => paintPanel(q, W, HH, p[0], p[1], 34, true)); k.mesh.visible = false; return k.mesh })
  function plate(kind: string, skin: THREE.Mesh): THREE.Group {
    const p = new THREE.Group()
    kit.box(1.5, 1.3, 0.07, 0, 0, 0, plateMat, false, p)
    const f = new THREE.Mesh(skin.geometry, skin.material); f.position.z = 0.045; p.add(f)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.box(0.08, 0.08, 0.05, sx * 0.67, sy * 0.57, 0.05, black, false, p)
    p.userData.kind = kind
    return p
  }

  // --- Walking machines ---
  function spawn(s: Spawn) {
    const grp = new THREE.Group(), body = new THREE.Group(); grp.add(body); kit.scene.add(grp)
    const W = 1.6, HH = 1.5, D = 1.1, y = 1.35
    for (const sx of [-1, 1]) kit.box(0.08, HH, D, sx * (W / 2 - 0.04), y, 0, shellMat, false, body)
    kit.box(W, 0.08, D, 0, y + HH / 2, 0, shellMat, false, body); kit.box(W, 0.1, D, 0, y - HH / 2, 0, m.dark, false, body)
    kit.box(W, HH, 0.07, 0, y, -D / 2 + 0.04, s.real ? m.mid : black, false, body)
    kit.cyl(0.1, 0.14, 0.5, -0.45, y + HH / 2 + 0.25, -0.1, m.mid, 8, body)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), m.bright); lamp.position.set(0.5, y + HH / 2 + 0.1, 0.2); body.add(lamp)
    const legs = [-0.42, 0.42].map((x) => { const l = kit.box(0.24, 0.66, 0.32, x, 0.33, 0, m.dark, false, grp); return l })
    const gears: THREE.Mesh[] = []
    if (s.real) {
      kit.box(W - 0.2, HH - 0.2, 0.03, 0, y, -D / 2 + 0.1, m.bright, false, body)
      for (const [gx, gy, r] of [[-0.36, 0.28, 0.34], [0.3, 0.36, 0.26]]) {
        const gear = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 8), black); gear.rotation.x = Math.PI / 2; gear.position.set(gx, y + gy, -0.1); body.add(gear); gears.push(gear)
        kit.box(r * 1.8, 0.14, 0.07, 0, 0, 0, m.metal, false, gear)
      }
      const read = new THREE.Mesh(proofs[Math.min(wave, 3)].geometry, proofs[Math.min(wave, 3)].material); read.position.set(0, y - 0.4, 0.1); body.add(read)
    } else {
      // Nothing in there but the props that hold it up.
      for (const sx of [-1, 1]) kit.box(0.06, 1.8, 0.06, 0, y, -0.1, m.metal, false, body).rotation.z = sx * 0.72
    }
    const fs: THREE.Group[] = []
    if (s.layers > 1) { const p = plate('plate', faces.second); p.position.set(0, y, D / 2 - 0.06); body.add(p); fs.push(p) }
    const p = plate('plate', faces.done); p.position.set(0, y, D / 2 + 0.05); body.add(p); fs.push(p)
    grp.traverse((o) => { o.castShadow = true })
    const x = LANES[s.lane], box: AABB = { x0: x - 0.8, x1: x + 0.8, z0: START_Z - 0.6, z1: START_Z + 0.6 }
    kit.colliders.push(box)
    grp.position.set(x, 0, START_Z)
    bots.push({ grp, body, legs, gears, faces: fs, x, z: START_Z, real: s.real, speed: s.speed, phase: Math.random() * 6, box, sink: 0, stun: 0, waitAt: wave === 0 && taught++ < 2 ? -3.4 : null })
  }
  function unlist(bot: Bot) {
    bots.splice(bots.indexOf(bot), 1)
    const i = kit.colliders.indexOf(bot.box); if (i >= 0) kit.colliders.splice(i, 1)
  }
  const mid = (bot: Bot) => new THREE.Vector3(bot.x, 1.4, bot.z)
  function burst(bot: Bot, dir: THREE.Vector3, force: number) {
    unlist(bot)
    sparks.burst(mid(bot), bot.real ? 60 : 34, 6)
    for (const l of bot.legs) bot.body.attach(l)
    debris.shatter(bot.body, dir, force); bot.grp.removeFromParent()
  }

  const make = (n: number, real: number, o: { layers?: number; runners?: number; speed: number; gap: number }) => {
    const kinds = shuffle(Array.from({ length: n }, (_, i) => i < real))
    let lane = Math.floor(Math.random() * 4), run = 0
    return kinds.map((r, i): Spawn => {
      // Every so often the next empties share a lane, one behind the other.
      if (!(run > 0 && !r)) { lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4; run = !r && Math.random() < 0.45 ? 1 : 0 } else run--
      const runner = !r && i > 2 && Math.random() < (o.runners ?? 0)
      return { lane, real: r, layers: Math.random() < (o.layers ?? 0) ? 2 : 1, speed: runner ? o.speed * 1.9 : o.speed, gap: run && !r ? o.gap * 0.45 : o.gap }
    })
  }
  function startWave() {
    lights = LIGHTS; spawnIn = 0.6; rest = 0; taught = 0
    board.redraw()
    if (wave === 0) queue = [
      { lane: 1, real: false, layers: 1, speed: 1.7, gap: 0 }, { lane: 2, real: true, layers: 1, speed: 1.7, gap: 0 },
      { lane: 0, real: false, layers: 1, speed: 1.4, gap: 1.3 }, { lane: 0, real: false, layers: 1, speed: 1.4, gap: 3 }, { lane: 3, real: true, layers: 1, speed: 1.3, gap: 2 }, { lane: 2, real: false, layers: 1, speed: 1.3, gap: 1 },
    ]
    if (wave === 1) queue = make(9, 4, { speed: 1.35, gap: 3.1 })
    if (wave === 2) queue = make(10, 4, { speed: 1.35, gap: 3.3, layers: 0.5 })
    if (wave === 3) queue = make(14, 5, { speed: 1.45, gap: 2.7, layers: 0.25, runners: 0.4 })
    if (wave === WAVES) wakeBoss()
  }
  function lose(head: string, body: string) {
    lights--
    mission.bad(head, body, c.nudge)
    if (lights > 0) return
    // Out of margin: clear the floor and run this stage again.
    g.ui.toast(c.retry, wave === WAVES ? c.retryBoss : c.retryBody, 'bad')
    g.fx.slow = 0.7
    for (const x of [...bots]) burst(x, new THREE.Vector3(0, 0, -1), 5)
    queue = []
    if (wave === WAVES) { boss.z = START_Z + 1; boss.mode = 'walk'; boss.timer = 3; lights = LIGHTS } else rest = 2.6
    retrying = wave < WAVES
  }
  let retrying = false, safe = 0

  // --- What the glove can do to a machine ---
  function tear(bot: Bot) {
    const f = bot.faces.pop()
    if (!f) return
    bot.stun = 0.45
    glove.pull({ obj: f, kind: 'plate', grip: 0.3 })
    g.sfx.rip(); g.player.shake = Math.max(g.player.shake, 0.12)
    sparks.burst(mid(bot).add(new THREE.Vector3(0, 0, 0.6)), 16, 4)
    if (!bot.faces.length) {
      bot.waitAt = bot.real ? null : bot.waitAt
      if (bot.real) g.sfx.from(mid(bot), () => g.sfx.pick())
    }
  }
  glove.onFly = (s) => {
    if (s.thing.data === 'hostile') {
      if (s.t > 0.1 && Math.hypot(s.p.x - g.player.pos.x, s.p.z - g.player.pos.z) < 0.75 && s.p.y < g.player.y + 2 && s.p.y > g.player.y + 0.1) {
        s.thing.data = null
        if (glove.held && !glove.busy) {
          // What you hold takes the hit.
          const own = glove.drop()
          if (own) glove.spit(own, g.camera.position.clone().add(new THREE.Vector3(0, -0.3, 0)), new THREE.Vector3(Math.random() * 6 - 3, 4, 3), 1)
          g.sfx.clang(); g.player.shake = 0.3
          return 'bounce'
        }
        // One hit at a time: a moment to get back on your feet.
        if (safe > 0) return 'bounce'
        safe = 1.4
        g.player.launch(s.v.x * 0.45, 2.6, s.v.z * 0.45)
        g.sfx.thud()
        lose(c.lostHit, c.lostHitBody)
        return 'bounce'
      }
      return
    }
    if (s.g >= 1 || s.v.length() < 8) return
    const n = () => [...s.hit].length
    if (boss.on && !s.hit.has(boss) && Math.abs(s.p.x - boss.x) < 2.2 && Math.abs(s.p.z - boss.z) < 1.1 && s.p.y < 4.6) {
      s.hit.add(boss)
      if (boss.mode !== 'open') { g.sfx.clang(); g.ui.toast(c.bossShut, c.bossShutBody); return 'bounce' }
      hurtBoss(s)
      return 'gone'
    }
    for (const bot of [...bots]) {
      if (s.hit.has(bot) || Math.abs(s.p.x - bot.x) > 1.15 || Math.abs(s.p.z - bot.z) > 0.8 || s.p.y > 2.7) continue
      s.hit.add(bot)
      const dir = s.v.clone().setY(0).normalize()
      if (bot.real) {
        burst(bot, dir, 5); g.sfx.smash(1); g.sfx.glass(); g.fx.hold = 0.1
        lose(c.lostReal, c.lostRealBody)
        return 'bounce'
      }
      burst(bot, dir, 9)
      smashed++
      mission.hit()
      g.sfx.from(s.p, () => g.sfx.smash(n()), 40)
      // The hit has weight: a few frozen frames, longer for each shell behind the first.
      g.fx.hold = 0.045 + n() * 0.02; g.player.shake = Math.max(g.player.shake, 0.22 + n() * 0.08); g.player.kick(0.012)
      if (n() > 1) { g.ui.toast(c.multi.replace('{n}', String(n())), c.multiBody); g.fx.slow = 0.22 }
    }
  }
  glove.onRest = () => { const old = glove.shots.filter((x) => x.still); if (old.length > 9) glove.remove(old[0]) }

  const openHollow = (x: Bot) => !x.real && !x.faces.length
  const ahead = (x: Bot) => x.sink === 0 && g.player.pos.z > x.z + 0.2
  type Pick = { bot: Bot } | { shot: Shot }
  function pickable(): Pick | null {
    const list: Pick[] = [...bots.filter((x) => x.faces.length && ahead(x)).map((bot) => ({ bot })), ...glove.shots.filter((s) => s.still || s.thing.data === 'hostile' || s.t > 0.35).map((shot) => ({ shot }))]
    // A claim in the air always wins over anything standing behind it.
    const live = glove.best(list.filter((p) => 'shot' in p && p.shot.thing.data === 'hostile'), (p) => 'shot' in p ? { pos: p.shot.p, r: 1.3 } : null, 14)
    return live ?? glove.best(list, (p) => 'bot' in p ? { pos: mid(p.bot), r: 0.95 } : { pos: p.shot.p, r: 0.5 }, 18)
  }
  function throwAt(): Bot | null {
    return glove.best(bots, (x) => x.sink > 0 || (x.real && !x.faces.length) ? null : { pos: mid(x), r: openHollow(x) ? 1.25 : 0.75 }, 24)
  }
  const bossAim = () => boss.on && boss.mode === 'open' && glove.best([boss], () => ({ pos: new THREE.Vector3(boss.x, 2.3, boss.z + 0.8), r: 1.8 }), 26)
  function use() {
    if (!mission.running) return
    if (glove.held) {
      if (glove.busy) return
      const bot = throwAt()
      let at: THREE.Vector3 | null = null
      if (bossAim()) at = new THREE.Vector3(boss.x, 2.3, boss.z + 0.8)
      else if (bot) { at = mid(bot); at.z += bot.stun > 0 || bot.waitAt !== null ? 0 : bot.speed * g.pace * at.distanceTo(g.camera.position) / 27 }
      const s = glove.fling(27, at)
      // Flat and spinning, like a saw blade.
      if (s) s.thing.obj.rotation.set(-1.35, 0, 0)
      return
    }
    const p = pickable()
    if (!p) return
    if ('bot' in p) { tear(p.bot); return }
    const hot = p.shot.thing.data === 'hostile'
    p.shot.thing.data = null
    glove.pull(p.shot.thing)
    if (hot) { mission.hit(); g.fx.hold = 0.07; g.player.shake = 0.2; g.sfx.clang() }
  }
  const prompt: Target = {
    label: () => '', use,
  }
  function reach(): Target | null {
    if (!mission.running) return null
    const v = `[${g.verb}] `
    if (glove.held) {
      if (bossAim()) prompt.label = () => v + c.core
      else {
        const bot = throwAt()
        if (bot) prompt.label = () => v + (openHollow(bot) ? c.smash : c.blind)
        else {
          const kept = glove.best(bots, (x) => x.real && !x.faces.length && x.sink === 0 ? { pos: mid(x), r: 0.9 } : null)
          if (!kept) return null
          prompt.label = () => c.real
        }
      }
      return prompt
    }
    const p = pickable()
    if (!p) return null
    prompt.label = () => v + ('bot' in p ? (p.bot.faces.length === 1 && p.bot.faces[0].position.z < 0.5 ? c.ripAgain : c.rip) : p.shot.thing.data === 'hostile' ? c.catchIt : c.pick)
    return prompt
  }

  // --- Boss: the Should-Work ---
  const boss = { on: false, hp: BOSS_HP, x: 0, z: START_Z + 1, mode: 'walk' as 'walk' | 'shout' | 'open' | 'reel' | 'dead', timer: 3, left: 0, wind: 0, door: 0, phase: 0 }
  const bg = new THREE.Group(); bg.visible = false; kit.scene.add(bg)
  const bossBody = new THREE.Group(); bg.add(bossBody)
  for (const s of [-1, 1]) kit.box(0.3, 3.6, 1.8, s * 2.05, 2.8, 0, shellMat, false, bossBody)
  kit.box(4.4, 0.3, 1.8, 0, 4.6, 0, m.dark, false, bossBody); kit.box(4.4, 0.3, 1.8, 0, 1.0, 0, m.dark, false, bossBody); kit.box(4.1, 3.4, 0.15, 0, 2.8, -0.8, black, false, bossBody)
  for (const s of [-1, 1]) { kit.cyl(0.28, 0.36, 1.1, s * 1.3, 5.2, -0.2, m.mid, 10, bossBody); kit.cyl(0.22, 0.22, 0.1, s * 0.8, 4.2, 0.92, m.bright, 12, bossBody).rotation.x = Math.PI / 2 }
  const bossLegs = [-1.2, 1.2].map((x) => kit.box(0.8, 1, 1.1, x, 0.5, 0, m.dark, false, bg))
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 2.4, 3.9, 0); kit.box(0.36, 2, 0.4, s * 0.1, -0.9, 0, m.metal, false, a); kit.box(0.7, 0.5, 0.7, s * 0.1, -1.9, 0.1, m.mid, false, a); bossBody.add(a); return a })
  const doors = [-1, 1].map((s) => {
    const d = new THREE.Group(); d.position.set(s * 1.9, 2.75, 0.86); kit.box(1.9, 3.2, 0.14, -s * 0.95, 0, 0, plateMat, false, d)
    for (const y of [-1.2, 1.2]) kit.box(1.7, 0.12, 0.08, -s * 0.95, y, 0.1, m.dark, false, d)
    bossBody.add(d)
    return d
  })
  // Speed counts twice here (how often it throws, how fast it flies), so on-call adds half.
  const bossPace = () => 1 + (g.pace - 1) / 2
  let logI = 0
  const log = kit.card(3.2, 2.3, 520, (q, W, HH) => {
    const [a, d] = c.logs[logI].split('\n')
    q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'; q.font = `800 120px ${CANVAS_STENCIL}`; q.fillText(a, W / 2, 160, W - 40)
    q.font = `700 40px ${CANVAS_TYPE}`; wrapText(q, d, W - 50).forEach((r, i) => q.fillText(r, W / 2, 240 + i * 48))
  }, bossBody)
  log.mesh.position.set(0, 2.75, 0.3)
  bg.traverse((o) => { o.castShadow = true })
  const bossBox: AABB = { x0: 99, x1: 99, z0: 99, z1: 99 }; kit.colliders.push(bossBox)
  function wakeBoss() {
    Object.assign(boss, { on: true, hp: BOSS_HP, z: START_Z + 1, mode: 'walk', timer: 3.2 })
    bg.visible = true; g.fx.noise = 0.9; g.player.shake = 0.7; g.sfx.growl(); g.sfx.thud()
    g.ui.say(c.bossIntro)
    // Something to throw from the start.
    for (let i = glove.shots.length; i < 2; i++) glove.spit({ obj: plate('plate', faces.done), kind: 'plate' }, new THREE.Vector3(i ? 2 : -2, 2, 1), new THREE.Vector3(0, 1, 0), 1)
  }
  function hurtBoss(s: Shot) {
    boss.hp--
    g.fx.hold = 0.16; g.fx.slow = 0.35; g.player.shake = 0.7; g.player.kick(0.05)
    g.fx.flash = g.reduceMotion ? 0 : 0.06
    g.sfx.smash(4); g.sfx.glass()
    sparks.burst(s.p, 90, 8)
    mission.hit()
    boss.mode = 'reel'; boss.timer = 1.3
    if (boss.hp > 0) { g.ui.toast(c.bossHit, c.bossHitBody); return }
    boss.mode = 'dead'; boss.on = false; g.fx.slow = 1.3; g.sfx.thunder()
    Object.assign(bossBox, { x0: 99, x1: 99, z0: 99, z1: 99 })
    for (const o of [...doors, ...arms, ...bossLegs]) bossBody.attach(o)
    debris.shatter(bossBody, new THREE.Vector3(0, 0.3, -1), 11); bg.visible = false
    for (const x of [...bots]) burst(x, new THREE.Vector3(0, 0, -1), 6)
    mission.finish()
  }
  function bossClaim() {
    const i = Math.floor(Math.random() * c.bossClaims.length), obj = plate('claim', faces.claims[i]), side = boss.left % 2 ? 1 : -1
    const from = new THREE.Vector3(boss.x + side * 2.4, 2.9, boss.z + 1.2), v = new THREE.Vector3(g.player.pos.x, g.player.y + 1.3, g.player.pos.z).sub(from)
    const s = glove.spit({ obj, kind: 'plate', grip: 0.3, data: 'hostile' }, from, v.normalize().multiplyScalar((9.5 + (BOSS_HP - boss.hp) * 0.7) * bossPace()), 0)
    s.spin.set(0, 0, 9)
    g.sfx.from(from, () => g.sfx.fling(), 30)
  }
  function moveBoss(dt: number) {
    const rage = BOSS_HP - boss.hp
    boss.timer -= dt * bossPace(); safe -= dt
    if (boss.mode === 'walk' && boss.timer <= 0) { boss.mode = 'shout'; boss.left = 2 + Math.ceil(rage / 2); boss.wind = 0.8 }
    else if (boss.mode === 'shout') {
      boss.wind -= dt * bossPace()
      if (boss.wind <= 0) { bossClaim(); boss.left--; boss.wind = 1.2 - rage * 0.08; if (boss.left <= 0) { boss.mode = 'open'; boss.timer = 4.8 - rage * 0.35; logI = (logI + 1) % c.logs.length; log.redraw(); g.sfx.alarm() } }
    } else if (boss.mode === 'open' && boss.timer <= 0) {
      boss.mode = 'walk'; boss.timer = 1
      if (rage > 0) spawn({ lane: Math.random() < 0.5 ? 0 : 3, real: false, layers: 1, speed: 1.9, gap: 0 })
    } else if (boss.mode === 'reel') { boss.z = Math.max(START_Z + 1, boss.z - dt * 4); if (boss.timer <= 0) { boss.mode = 'walk'; boss.timer = 0.8 } }
    if (boss.mode !== 'reel') {
      boss.z += dt * 0.42 * bossPace()
      boss.x += Math.sign(g.player.pos.x * 0.55 - boss.x) * dt * 0.7
    }
    if (boss.z > 2.5) { boss.z = START_Z + 1; lights = 1; lose(c.lostBlind, c.lostBlindBody) }
    // Its error log only shows in front, so nobody gets past it.
    g.player.pos.z = Math.max(g.player.pos.z, boss.z + 1.9)
    const open = boss.mode === 'open' || boss.mode === 'reel' ? 1 : 0
    boss.door += (open - boss.door) * Math.min(1, dt * 9)
    doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * boss.door * 2.1 })
    const before = Math.sin(boss.phase); boss.phase += dt * 3.4
    if (Math.sign(before) !== Math.sign(Math.sin(boss.phase))) { g.sfx.from({ x: boss.x, z: boss.z }, () => g.sfx.thud(0.7), 30); g.player.shake = Math.max(g.player.shake, 0.1) }
    bossLegs.forEach((l, i) => { l.position.y = 0.5 + Math.max(0, Math.sin(boss.phase + i * Math.PI)) * 0.35 })
    arms.forEach((a, i) => { const up = boss.mode === 'shout' && boss.left % 2 === i ? Math.max(0, 1 - boss.wind * 1.4) : 0; a.rotation.x += (-up * 2.4 - a.rotation.x) * Math.min(1, dt * 14) })
    bg.position.set(boss.x, 0, boss.z); bossBody.rotation.x = boss.mode === 'reel' ? -0.16 : 0; bossBody.rotation.z = Math.sin(boss.phase) * 0.025
    Object.assign(bossBox, { x0: boss.x - 2.2, x1: boss.x + 2.2, z0: boss.z - 1, z1: boss.z + 1 })
  }

  kit.shadowsOn()
  const guide = marker(kit.scene)
  const mission = new Mission(g, 'l1', c.mission, {
    begin: () => startWave(),
    step: () => wave,
    clear: () => { glove.clear(); boss.on = false },
    achs: ['film'],
    stats: () => [[String(smashed), c.statSmashed], [String(shipped), c.statShipped]],
    cleared: () => { if (mission.miss === 0) g.unlock('film') },
  })

  function stepBots(dt: number) {
    for (const bot of [...bots]) {
      bot.stun -= dt
      if (bot.sink > 0) {
        bot.sink += dt * 1.8; bot.grp.position.y = -bot.sink * bot.sink * 2.6
        if (bot.sink > 1) { unlist(bot); bot.grp.removeFromParent() }
        continue
      }
      const block = bots.some((o) => o !== bot && o.x === bot.x && o.z > bot.z && o.z - bot.z < 1.9 && o.sink === 0)
      const go = bot.stun <= 0 && !block && !(bot.waitAt !== null && bot.z >= bot.waitAt)
      if (go) bot.z += bot.speed * g.pace * dt
      const before = Math.sin(bot.phase); if (go) bot.phase += dt * bot.speed * (bot.real ? 4.2 : 5.4)
      const now = Math.sin(bot.phase)
      if (go && bot.real && Math.sign(before) !== Math.sign(now)) g.sfx.from(bot, () => g.sfx.stomp(), 12)
      bot.legs.forEach((l, i) => { const s = Math.sin(bot.phase + i * Math.PI); l.position.y = 0.33 + Math.max(0, s) * 0.2; l.position.z = -Math.cos(bot.phase + i * Math.PI) * 0.16 })
      // Empty ones are light on their feet. Nobody says so, but you can learn to see it.
      const bounce = bot.real ? 0.025 : 0.075
      bot.body.position.y = Math.abs(now) * bounce; bot.body.rotation.z = now * (bot.real ? 0.018 : 0.06)
      bot.body.rotation.x = bot.stun > 0 ? -bot.stun * 0.5 : 0
      bot.gears.forEach((q, i) => { q.rotation.y += dt * (i % 2 ? -3.4 : 2.6) })
      bot.grp.position.set(bot.x, 0, bot.z)
      bot.box.z0 = bot.z - 0.6; bot.box.z1 = bot.z + 0.6
      if (bot.z < GATE_Z) continue
      bot.sink = 0.01; Object.assign(bot.box, { x0: 99, x1: 99, z0: 99, z1: 99 })
      if (bot.real && !bot.faces.length) { shipped++; mission.hit(); g.sfx.from(bot, () => g.sfx.pick(), 30) }
      else if (bot.real) lose(c.lostBlind, c.lostBlindBody)
      else lose(c.lostHollow, c.lostHollowBody)
    }
  }

  return {
    id: 'l1', title: t.floors.l1, music: 'foundry', bounds: { x0: -7.4, x1: 7.4, z0: START_Z - 0.9, z1: 10.6 }, spawn: [0, 4.2, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    reach,
    useAir: () => { if (glove.held) use() },
    get answers() {
      return { field: JSON.stringify({
        wave, lights, held: !!glove.held && !glove.busy, rest,
        bots: bots.filter((x) => x.sink === 0).map((x) => ({ x: x.x, z: x.z, closed: x.faces.length, real: x.real })),
        shots: glove.shots.map((s) => ({ x: s.p.x, y: s.p.y, z: s.p.z, hot: s.thing.data === 'hostile', still: s.still })),
        boss: boss.on ? { x: boss.x, z: boss.z, mode: boss.mode, hp: boss.hp } : null,
      }) }
    },
    objective() {
      if (!mission.running) return t.doneObj
      if (boss.on) return boss.mode === 'open' ? (glove.held ? c.objBossOpen : c.objBossAmmo) : c.objBossDodge
      if (wave === 0 && bots.length) {
        if (bots.some(openHollow)) return glove.held ? c.objSmash : c.objRip
        if (bots.some((x) => x.faces.length && x.waitAt !== null)) return glove.held ? c.objHold : c.objRip
        if (bots.some((x) => x.real && !x.faces.length)) return c.objPass
      }
      return glove.held && !bots.some(openHollow) ? c.objHold : c.objWave
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        const done = Array.from({ length: WAVES + BOSS_HP }, (_, i) => i < WAVES ? (i < wave ? true : undefined) : (BOSS_HP - boss.hp > i - WAVES ? true : undefined))
        mission.hud([[c.lights, '●'.repeat(Math.max(0, lights)) + '○'.repeat(LIGHTS - Math.max(0, lights))]], done)
        stepBots(dt)
        if (boss.on) moveBoss(dt)
        else if (rest > 0) { rest -= dt; if (rest <= 0) { if (!retrying) wave++; retrying = false; startWave() } }
        else if (queue.length) {
          // The first two teach: one at a time, and they wait for the player.
          const gated = wave === 0 && bots.some((x) => x.waitAt !== null)
          if (!gated) spawnIn -= dt * g.pace
          if (spawnIn <= 0 && !gated) { const s = queue.shift(); if (s) { spawn(s); spawnIn = s.gap } }
        } else if (!bots.length && mission.running) {
          g.ui.toast(c.waveClear.replace('{s}', c.stages[wave]), c.waveClearBody); g.sfx.ok(wave + 2); g.fx.slow = 0.4
          rest = 2.4
        }
      }
      glove.update(dt); debris.update(dt)
      bulbs.forEach((l, i) => { l.material = i < lights ? m.bright : m.off })
      product.rotation.y += dt * 0.4; product.position.y = 5.6 + Math.sin(time * 1.2) * 0.05
      parts.forEach((p, i) => { p.visible = i <= Math.min(wave, 3) })
      const first = wave === 0 ? bots.find((x) => x.waitAt !== null) : undefined
      guide.visible = mission.running && !!first
      if (first) guide.position.set(first.x, 3 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), first.z)
      guide.rotation.y += dt * 2
      sparks.update(dt); dust(dt, time)
    },
  }
}
