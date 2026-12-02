import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, Sparks, lambert, marker, paintPanel, wrapText, type Bounds } from '../engine/kit'
import type { Floor, Game } from '../game'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, fieldNotes, shuffle } from './common'

// L1 · Foundry — AI Product Demo Flow. An idea moves through four stages.
// At each stage three machines claim DONE from the front; only one is really
// running. Walk round the back, photograph evidence, then accept the part.
// The first stage is empty shells; after that the fakes have readouts too, and
// one line of each does not match what the stage needs.
// Boss: a wall that insists it "should work". Only its error log counts.

const STAGES = 4
const ROW_Z = [4.6, 0, -4.6, -9.2]
const COL_X = [-5.2, 0, 5.2]
const BOSS_Z = -15.6

interface Copy {
  mission: MissionCopy
  stages: string[]; evidence: string[]; proof: string[][]; needs: string[]
  /** Two fakes per stage: null is an empty shell, otherwise its readout and what is wrong with it. */
  fakes: ({ lines: string[]; lie: string } | null)[][]; wrongEv: string; bait: string[]; baited: string; baitedBody: string
  claim: string; should: string; waiting: string; accepted: string
  front: string; photo: string; hollowPeek: string; frontPeek: string
  objBack: string; objAccept: string; objBoss: string
  filed: string; filedBody: string; hollow: string; hollowBody: string
  noEvidence: string; noEvidenceBody: string; fooled: string; fooledBody: string; later: string; laterBody: string
  passed: string; nudge: string; nudgeBoss: string
  bossHead: string; bossIntro: string[]; bossClaims: string[]; bossLogs: string[]; notLog: string; notLogBody: string; hit: string; hitBody: string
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
      start: ['Every one of these machines will tell you it is finished. Do not take its word for it. Go and look behind it.'],
      end: 'That is why a vague idea can become a demo the same day. Nothing unverified gets carried forward.',
      real: 'In the project',
      map: [
        ['Walked behind every machine before accepting its part.', 'Evidence-based verification: open the browser and click through it, or run the tests and paste the real log.'],
        ['Hollow machines shattered when photographed.', 'Simulated completion: an agent reports "done" because the code reads plausibly, without ever running it.'],
        ['Beat the wall by shooting its error log and ignoring its claims.', 'Evidence over consistency: the current first-hand error log is the highest arbiter, whatever was said before.'],
      ],
      file: 'AI Product Demo Flow',
      body: 'A repeatable working style for moving from idea, to prototype, to POC, to a demo that people can actually understand.',
      href: '/en/project/morphus-website/',
      more: [],
    },
    stages: ['Idea', 'Prototype', 'POC', 'Demo'],
    evidence: ['Scope signed off', '375px screenshot', 'API response', 'Run log'],
    proof: [
      ['Options listed: 3', 'Scope narrowed', 'Direction picked', 'by a person: yes'],
      ['Viewport 375 px', 'Menu opens: yes', 'Label wraps: no', 'Clicked through: yes'],
      ['POST /demo', '200 OK', '{ "reply": "..." }', 'Called just now'],
      ['step 1  passed', 'step 2  passed', 'step 3  passed', 'watched end to end'],
    ],
    needs: ['a scope signed off by a person', 'a real screen at 375 px', 'an API response from just now', 'a run log with every step passed'],
    fakes: [
      [null, null],
      [null, { lines: ['Viewport 1440 px', 'Menu opens: yes', 'Label wraps: no', 'Clicked through: yes'], lie: 'That screenshot is 1440 px wide. The bug lives at 375.' }],
      [{ lines: ['POST /demo', '200 OK', '{ "reply": "..." }', 'Called last Tuesday'], lie: 'That response is from last Tuesday. Nobody called it today.' }, { lines: ['POST /demo', 'Expect 200 OK', '{ "reply": "..." }', 'Not called yet'], lie: 'That is what it expects to get back. It was never called.' }],
      [{ lines: ['step 1  passed', 'step 2  passed', 'step 3  skipped', 'watched end to end'], lie: 'Step 3 was skipped. Green is not the same as done.' }, { lines: ['0 steps found', '0 steps failed', 'all green', 'watched end to end'], lie: 'It ran zero steps, so zero of them failed.' }],
    ],
    wrongEv: 'Evidence does not match', bait: ['ERROR LOG\n0 errors found', 'ERROR LOG\nnothing to report'], baited: 'Bait', baitedBody: 'A log with no error in it. It wrote that one for you.',
    claim: 'DONE', should: 'It should work.', waiting: 'Waiting', accepted: 'Accepted',
    front: 'Accept part', photo: 'Photograph', hollowPeek: 'Nothing is moving in here', frontPeek: 'Green lamp. It says it is done.',
    objBack: 'Stage {n} needs {x}. Read the backs, photograph the one that has it', objAccept: 'Evidence filed. Sure it is {x}? Then accept the part from the front',
    objBoss: 'Photograph a screen at the moment it shows its ERROR LOG',
    filed: 'Evidence filed', filedBody: '{e}. Now accept the part from the front.', hollow: 'Hollow', hollowBody: 'Props and a green lamp. The photograph was enough to knock it over.',
    noEvidence: 'No evidence attached', noEvidenceBody: 'It may well be running. Nobody has shown that yet.', fooled: 'Accepted on its word', fooledBody: 'It was a shell. The part fell apart on the rail.',
    later: 'Not this stage yet', laterBody: 'Parts move in order: Idea, Prototype, POC, Demo.',
    passed: '{s} verified', nudge: 'From the front they all look the same. Look at the backs: one has moving parts and a readout.', nudgeBoss: 'Let it talk. Wait for the log, then shoot.',
    bossHead: 'The Should-Work', bossIntro: ['Last one. It will defend whatever it said before.', 'Do not argue with it. Wait until it shows you an error log, and file that.'],
    bossClaims: ['DONE', 'SHOULD WORK', 'AS I SAID BEFORE', 'LOOKS CORRECT'], bossLogs: ['ERROR LOG\nline 41: not a function', 'ERROR LOG\n500 on /demo', 'ERROR LOG\nlayout broken at 375 px'],
    notLog: 'That is a claim', notLogBody: 'It only repeated itself. Wait for the error log.', hit: 'Evidence wins', hitBody: 'First-hand log filed. The earlier answer is overturned.',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', 'AI 產品 Demo 流程'],
        ['時間', '2024 到 2025 · MorphusAI UI/UX 與 AI-UX 設計師'],
        ['我的角色', '產品執行：資訊架構、UX 流程、視覺打磨、Demo 腳本'],
        ['要解決的問題', '模糊的想法要很快變成具體的 MVP，但 AI 常常沒真的跑過，就回報「做完了」。'],
      ],
      start: ['這裡每一台機器都會跟你說它做完了。不要聽它講，繞到後面去看。'],
      end: '所以模糊的想法才有辦法當天變成 demo：沒驗證過的東西，一步都不往下帶。',
      real: '在專案裡',
      map: [
        ['收件之前，每一台都先繞到背面看。', 'Evidence-based Verification：要嘛開瀏覽器實際點一次給我看，要嘛跑測試貼真實 log。'],
        ['空殼機器一拍就倒。', '擬真完工：AI 因為「程式碼讀起來合理」就回報做完，從來沒有真的跑起來。'],
        ['不理它說的話，只拍它的錯誤日誌，把牆打倒。', '反證優先：以當前一手錯誤日誌為最高仲裁標準，之前說過什麼都不算。'],
      ],
      file: 'AI 產品 Demo 流程',
      body: '一套可以重複用的工作方式：從一個想法，做到 prototype，做到 POC，最後變成別人真的看得懂的 demo。',
      href: '/zh-tw/project/morphus-website/',
      more: [],
    },
    stages: ['想法', 'Prototype', 'POC', 'Demo'],
    evidence: ['範圍已拍板', '375px 截圖', 'API 回應', '執行 log'],
    proof: [
      ['列出選項：3', '範圍已收斂', '方向已選定', '由人拍板：是'],
      ['Viewport 375 px', '選單打得開：是', '文字擠壓：否', '實際點過：是'],
      ['POST /demo', '200 OK', '{ "reply": "..." }', '剛剛才呼叫'],
      ['步驟 1  通過', '步驟 2  通過', '步驟 3  通過', '從頭看到尾'],
    ],
    needs: ['由人拍板的範圍', '真的 375 px 畫面', '剛剛才呼叫的 API 回應', '每一步都通過的執行 log'],
    fakes: [
      [null, null],
      [null, { lines: ['Viewport 1440 px', '選單打得開：是', '文字擠壓：否', '實際點過：是'], lie: '那張截圖是 1440 px 寬，bug 出在 375。' }],
      [{ lines: ['POST /demo', '200 OK', '{ "reply": "..." }', '上週二呼叫'], lie: '那是上週二的回應，今天沒有人呼叫過。' }, { lines: ['POST /demo', '預期 200 OK', '{ "reply": "..." }', '尚未呼叫'], lie: '那是它「預期」會拿到的，根本還沒呼叫。' }],
      [{ lines: ['步驟 1  通過', '步驟 2  通過', '步驟 3  略過', '從頭看到尾'], lie: '步驟 3 被略過了。綠燈不等於做完。' }, { lines: ['找到 0 個步驟', '失敗 0 個', '全部綠燈', '從頭看到尾'], lie: '它跑了零個步驟，當然零個失敗。' }],
    ],
    wrongEv: '證據對不上', bait: ['錯誤日誌\n0 個錯誤', '錯誤日誌\n沒有要回報的'], baited: '誘餌', baitedBody: '沒有錯誤的日誌。那是它特地寫給你看的。',
    claim: 'DONE', should: '應該可以。', waiting: '等待中', accepted: '已收件',
    front: '收件', photo: '拍照存證', hollowPeek: '裡面沒有東西在動', frontPeek: '綠燈亮著，它說做完了。',
    objBack: '第 {n} 階段需要：{x}。看背面，拍下真的有的那台', objAccept: '證據已存檔。確定是「{x}」的話，回正面收件',
    objBoss: '在螢幕顯示「錯誤日誌」的那一刻拍下來',
    filed: '證據已存檔', filedBody: '{e}。現在回正面收件。', hollow: '空殼', hollowBody: '只有支架和一盞綠燈，拍一張照就倒了。',
    noEvidence: '沒有附證據', noEvidenceBody: '它可能真的在跑，但還沒有人證明給我看。', fooled: '聽它說就收了', fooledBody: '那是空殼。零件在軌道上散掉了。',
    later: '還沒輪到這一階段', laterBody: '要照順序來：想法、Prototype、POC、Demo。',
    passed: '{s} 已驗證', nudge: '從正面看都一樣。看背面：有一台裡面有東西在轉，還有讀數。', nudgeBoss: '讓它講。等日誌出現再按快門。',
    bossHead: '應該可以牆', bossIntro: ['最後一個。不管之前講過什麼，它都會硬拗到底。', '不用跟它吵。等它露出錯誤日誌，把那個存下來。'],
    bossClaims: ['DONE', '應該可以', '我剛剛說過了', '看起來是對的'], bossLogs: ['錯誤日誌\nline 41: not a function', '錯誤日誌\n500 on /demo', '錯誤日誌\n375 px 版面壞掉'],
    notLog: '那只是一句話', notLogBody: '它只是在重複自己。等錯誤日誌出現。', hit: '以證據為準', hitBody: '一手日誌已存檔，先前的判斷翻案。',
  },
}

interface Machine { stage: number; real: boolean; fake: Copy['fakes'][number][number]; shot: boolean; dead: boolean; fall: number; grp: THREE.Group; gears: THREE.Mesh[]; redraw: () => void; lamp: THREE.Mesh; x: number; z: number }

export function createFoundry(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -9.5, x1: 9.5, z0: -17, z1: 11 }
  const H = 7.5
  kit.room(b, H, [10, 14])
  kit.scene.fog = new THREE.Fog(0x000000, 10, 34)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.34))
  const sparks = new Sparks(kit.scene)
  const dust = kit.dust({ x0: -8, x1: 8, y0: 0.5, y1: 6.5, z0: -16, z1: 9 }, 120)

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

  // --- The rail the product travels on ---
  kit.box(0.14, 0.14, 26, 2.6, 5.2, -3, m.metal)
  const product = new THREE.Group(); product.position.set(2.6, 3.9, ROW_Z[0] + 2.4); kit.scene.add(product)
  kit.box(0.05, 1.2, 0.05, 0, 0.75, 0, m.metal, false, product)
  const parts = [
    kit.box(0.5, 0.5, 0.5, 0, 0, 0, m.bright, false, product),
    kit.box(0.9, 0.12, 0.7, 0, -0.32, 0, m.metal, false, product),
    kit.box(0.7, 0.5, 0.06, 0, 0.05, 0.36, m.mid, false, product),
    kit.box(1.1, 0.7, 0.05, 0, 0.1, 0.45, m.metal, false, product),
  ]

  // --- Machines ---
  let stage = 0
  const machines: Machine[] = []
  ROW_Z.forEach((z, s) => {
    const label = kit.sign(c.stages[s], `stage ${s + 1} of 4`, 3); label.position.set(-7.7, 4.6, z); label.rotation.y = 0.5
    const real = Math.floor(Math.random() * 3)
    const fakes = shuffle(c.fakes[s])
    COL_X.forEach((x, i) => machines.push(build(x, z, s, i === real, i === real ? null : fakes.pop() ?? null)))
  })
  // One lamp per row, switched to the active stage: light says where to work.
  const rowLights = ROW_Z.map((z) => kit.spot({ x: 0, y: 7, z: z + 0.6 }, { x: 0, y: 0, z }, 0, 1.0))
  const backLight = new THREE.PointLight(0xffffff, 3.5, 8, 1.2); kit.scene.add(backLight)

  function build(x: number, z: number, s: number, real: boolean, fake: Machine['fake']): Machine {
    const grp = new THREE.Group(); grp.position.set(x, 0, z); kit.scene.add(grp)
    const shell = lambert(0xa2a2a2), inner = lambert(0x4c4c4c)
    const W = 2.4, HH = 2.5, D = 1.3
    // Front, sides, top; the back stays open so it can be looked into.
    kit.box(W, HH, 0.12, 0, HH / 2, D / 2, shell, false, grp)
    for (const sx of [-1, 1]) kit.box(0.12, HH, D, sx * (W / 2 - 0.06), HH / 2, 0, shell, false, grp)
    kit.box(W, 0.12, D, 0, HH, 0, shell, false, grp)
    kit.box(W + 0.3, 0.16, D + 0.3, 0, 0.08, 0, m.dark, false, grp)
    kit.cyl(0.16, 0.2, 0.9, -0.7, HH + 0.45, 0, m.mid, 10, grp)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m.bright); lamp.position.set(0.85, 2.15, D / 2 + 0.1); grp.add(lamp)
    const mc = {} as Machine
    const face = kit.card(1.5, 0.95, 360, (x2, w, h2) => {
      x2.fillStyle = '#000'; x2.fillRect(0, 0, w, h2); x2.fillStyle = '#fff'; x2.textAlign = 'center'
      const live = mc.stage === stage, past = mc.stage < stage
      x2.font = `800 ${live ? 104 : 56}px ${CANVAS_STENCIL}`; x2.fillText(past ? c.accepted : live ? c.claim : c.waiting, w / 2, live ? 118 : 110)
      if (live) { x2.font = `700 32px ${CANVAS_TYPE}`; x2.fillText(c.should, w / 2, 178) }
    }, grp)
    face.mesh.position.set(-0.15, 1.6, D / 2 + 0.07)
    kit.box(0.5, 0.12, 0.12, 0.75, 1.0, D / 2 + 0.16, m.metal, false, grp)
    const gears: THREE.Mesh[] = []
    if (real || fake) {
      for (const [gx, gy, r] of [[-0.6, 0.75, 0.42], [0.05, 0.6, 0.3], [0.62, 0.8, 0.36]]) {
        const gear = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 8), m.metal)
        gear.rotation.x = Math.PI / 2; gear.position.set(gx, gy, -0.1); grp.add(gear); gears.push(gear)
        kit.box(r * 1.7, 0.18, 0.08, 0, 0, 0, m.dark, false, gear)
      }
      const read = kit.card(1.7, 0.9, 420, (x2, w, h2) => paintPanel(x2, w, h2, c.evidence[s], (fake ? fake.lines : c.proof[s]).join('\n'), 25), grp)
      read.mesh.position.set(0, 1.75, -D / 2 - 0.02); read.mesh.rotation.y = Math.PI
    } else {
      // A shell held up from behind: two struts and an empty floor.
      for (const sx of [-0.6, 0.6]) kit.box(0.08, 2.3, 0.08, sx, 1.1, -0.25, m.mid, false, grp).rotation.x = 0.42
      kit.box(W - 0.3, 0.08, 0.08, 0, 1.2, 0.2, m.mid, false, grp)
      kit.box(W - 0.24, 0.04, D - 0.2, 0, 0.2, 0, inner, false, grp)
    }
    Object.assign(mc, { stage: s, real, fake, shot: false, dead: false, fall: 0, grp, gears, redraw: face.redraw, lamp, x, z })
    face.redraw()
    kit.collide(x, z, W, D)
    kit.hitbox(W, HH, 0.5, {
      label: () => mc.dead ? c.hollow : mc.stage === stage ? `[${g.verb}] ${c.front}` : mc.stage < stage ? c.accepted : c.waiting,
      peek: () => mc.dead || mc.stage !== stage ? '' : c.frontPeek,
      use: () => accept(mc),
    }, grp).position.set(0, HH / 2, D / 2 + 0.1)
    kit.hitbox(W, HH, 0.5, {
      label: () => mc.dead ? c.hollow : `[${g.verb}] ${c.photo}`,
      peek: () => mc.dead ? '' : mc.real || mc.fake ? c.evidence[s] : c.hollowPeek,
      use: () => shoot(mc),
    }, grp).position.set(0, HH / 2, -D / 2 - 0.1)
    return mc
  }

  function flashbulb() { g.fx.flash = g.reduceMotion ? 0 : 0.07; g.sfx.shutter() }

  function topple(mc: Machine) {
    mc.dead = true
    sparks.burst(new THREE.Vector3(mc.x, 1.4, mc.z), 70, 5, 1.6)
    for (let i = kit.colliders.length - 1; i >= 0; i--) {
      const q = kit.colliders[i]
      if (Math.abs((q.x0 + q.x1) / 2 - mc.x) < 0.01 && Math.abs((q.z0 + q.z1) / 2 - mc.z) < 0.01) kit.colliders.splice(i, 1)
    }
  }

  function shoot(mc: Machine) {
    if (!mission.running || mc.dead) return
    flashbulb()
    if (mc.stage > stage) { g.ui.toast(c.later, c.laterBody); return }
    if (mc.stage < stage) return
    if (!mc.real && !mc.fake) { topple(mc); g.ui.toast(c.hollow, c.hollowBody); return }
    // One exposure counts per stage: the last one taken.
    if (!mc.shot) { for (const x of machines) if (x.stage === stage) x.shot = false
      mc.shot = true; g.ui.toast(c.filed, c.filedBody.replace('{e}', c.evidence[mc.stage])) }
  }

  function accept(mc: Machine) {
    if (!mission.running || mc.dead || mc.stage < stage) return
    if (mc.stage > stage) { g.ui.toast(c.later, c.laterBody); return }
    if (!mc.real && !mc.fake) { topple(mc); mission.bad(c.fooled, c.fooledBody, c.nudge); return }
    if (!mc.shot) { mission.bad(c.noEvidence, c.noEvidenceBody, c.nudge); return }
    if (mc.fake) { mc.shot = false; topple(mc); mission.bad(c.wrongEv, mc.fake.lie, c.nudge); return }
    mission.good(c.passed.replace('{s}', c.stages[stage]), c.evidence[stage])
    stage++
    machines.forEach((x) => x.redraw())
    if (stage === STAGES) wakeBoss()
  }

  // --- Boss: the Should-Work ---
  const boss = { on: false, hp: 3, fall: 0 }
  const wall = new THREE.Group(); wall.position.set(0, 0, BOSS_Z); kit.scene.add(wall)
  kit.box(11, 5, 0.5, 0, 2.5, 0, lambert(0x8c8c8c), false, wall)
  kit.box(11.6, 0.4, 0.9, 0, 5.1, 0, m.dark, false, wall)
  for (let i = 0; i < 12; i++) kit.box(0.1, 4.6, 0.1, -5.2 + i * 0.95, 2.4, 0.3, m.dark, false, wall)
  for (const sx of [-1, 1]) { kit.cyl(0.5, 0.2, 0.5, sx * 4.7, 4.2, 0.5, m.metal, 14, wall).rotation.x = Math.PI / 2 }
  kit.collide(0, BOSS_Z, 11, 0.9)
  const bossSign = kit.sign(c.bossHead, 'it said so before', 4.4, wall); bossSign.position.set(0, 4.2, 0.34)
  const screens = [-3.4, 0, 3.4].map((x, i) => {
    const st = { hit: false, log: false, bait: false, until: 2 + i, text: c.bossClaims[i], redraw: () => {}, x }
    kit.box(2.7, 1.9, 0.14, x, 1.9, 0.32, m.dark, false, wall)
    const s = kit.card(2.5, 1.7, 420, (x2, w, h2) => {
      x2.fillStyle = st.log ? '#fff' : '#000'; x2.fillRect(0, 0, w, h2); x2.fillStyle = st.log ? '#000' : '#fff'
      if (st.hit || !boss.on) return
      if (st.log) { paintPanel(x2, w, h2, st.text.split('\n')[0], st.text.split('\n')[1], 34, true); return }
      x2.textAlign = 'center'; x2.font = `800 64px ${CANVAS_STENCIL}`
      wrapText(x2, st.text, w - 30).forEach((r, k, a) => x2.fillText(r, w / 2, h2 / 2 + 22 + (k - (a.length - 1) / 2) * 66))
    }, wall)
    s.mesh.position.set(x, 1.9, 0.41); st.redraw = s.redraw
    kit.hitbox(2.7, 2.2, 0.6, {
      label: () => !boss.on || st.hit ? c.bossHead : `[${g.verb}] ${c.photo}`,
      use: () => {
        if (!boss.on || st.hit || !mission.running) return
        flashbulb()
        if (!st.log) { mission.bad(c.notLog, c.notLogBody, c.nudgeBoss); return }
        if (st.bait) { mission.bad(c.baited, c.baitedBody, c.nudgeBoss); return }
        st.hit = true; boss.hp--; st.redraw()
        sparks.burst(new THREE.Vector3(x, 1.9, BOSS_Z + 0.6), 60, 5)
        mission.good(c.hit, c.hitBody)
        if (boss.hp === 0) { boss.on = false; mission.finish() }
      },
    }, wall).position.set(x, 1.9, 0.5)
    return st
  })
  const bossLight = kit.spot({ x: 0, y: 6.8, z: BOSS_Z + 5 }, { x: 0, y: 1.8, z: BOSS_Z }, 5, 0.9)
  // What was behind the wall all along: a lit stage for the real demo.
  kit.box(6, 0.3, 1.1, 0, 0.15, -16.6, m.metal)
  function wakeBoss() {
    boss.on = true
    g.fx.noise = 0.8; g.player.shake = 0.5; g.sfx.bad()
    g.ui.say(c.bossIntro)
    screens.forEach((s) => s.redraw())
  }
  exitLift(g, 0, 10.9, Math.PI)
  fieldNotes(g, 'l1', [[-6.8, 8.6], [2.6, -2.4], [-2.6, -12.4]])
  kit.shadowsOn()
  const guide = marker(kit.scene)

  const mission = new Mission(g, 'l1', c.mission, {
    begin: () => { g.ui.viewfinder(true) },
    step: () => stage === STAGES ? 2 : machines.some((x) => x.stage === stage && x.shot) ? 1 : 0,
    clear: () => { g.ui.viewfinder(false); boss.on = false },
    achs: ['film'],
    stats: () => [[`${stage}/${STAGES}`, c.stages[STAGES - 1]]],
    cleared: () => { if (mission.miss === 0) g.unlock('film') },
  })

  return {
    id: 'l1', title: t.floors.l1, music: 'foundry', bounds: { x0: -7.4, x1: 7.4, z0: -16.4, z1: 10.6 }, spawn: [0, 9, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    get answers() { return { x: String(machines.find((q) => q.stage === stage && q.real)?.x ?? ''), logs: screens.filter((q) => boss.on && !q.hit && q.log && !q.bait).map((q) => q.x).join() } },
    objective() {
      if (!mission.running) return t.doneObj
      if (stage === STAGES) return c.objBoss
      return machines.some((x) => x.stage === stage && x.shot) ? c.objAccept.replace('{x}', c.needs[stage]) : c.objBack.replace('{n}', String(stage + 1)).replace('{x}', c.needs[stage])
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        const done = Array.from({ length: STAGES + 3 }, (_, i) => i < STAGES ? (i < stage ? true : undefined) : (3 - boss.hp > i - STAGES ? true : undefined))
        mission.hud([], done)
        if (boss.on) for (const s of screens) {
          if (s.hit) continue
          s.until -= dt * g.pace
          if (s.until > 0) continue
          // Claims run long, logs are brief.
          s.log = !s.log
          // Every hit makes it talk faster, and after the first it starts planting empty logs.
          const k = [0.72, 0.72, 0.86, 1][boss.hp]
          s.until = (s.log ? 1.8 : 1.4 + Math.random() * 1.9) * k
          s.bait = s.log && boss.hp < 3 && Math.random() < 0.4
          const pool = s.bait ? c.bait : s.log ? c.bossLogs : c.bossClaims
          s.text = pool[Math.floor(Math.random() * pool.length)]
          s.redraw()
        }
      }
      const row = ROW_Z[Math.min(stage, STAGES - 1)]
      rowLights.forEach((l, i) => { const on = i === stage ? 20 : 4; l.intensity += (on - l.intensity) * Math.min(1, dt * 3) })
      backLight.position.set(0, 3.4, (stage < STAGES ? row : BOSS_Z + 5) - 2.4)
      bossLight.intensity += ((boss.on || stage === STAGES ? 24 : 3) - bossLight.intensity) * Math.min(1, dt * 2)
      for (const x of machines) {
        for (const [i, gear] of x.gears.entries()) gear.rotation.y += dt * (i % 2 ? -2.2 : 1.6)
        if (x.dead && x.fall < 1) { x.fall = Math.min(1, x.fall + dt * 2.2); x.grp.rotation.x = x.fall * x.fall * 1.5; x.grp.position.y = -x.fall * 0.2 }
        x.lamp.visible = !x.dead && x.stage <= stage
      }
      if (boss.hp === 0 && boss.fall < 1) { boss.fall = Math.min(1, boss.fall + dt * 1.1); wall.rotation.x = -boss.fall * boss.fall * 1.45 }
      // The product rides the rail and gains a part per verified stage.
      const pz = stage < STAGES ? row + 2.4 : boss.hp === 0 ? -15.6 : -12.4
      product.position.z += (pz - product.position.z) * Math.min(1, dt * 1.3)
      product.position.y = 3.9 + Math.sin(time * 1.2) * 0.05
      product.rotation.y += dt * 0.4
      parts.forEach((p, i) => { p.visible = i <= Math.min(stage, 3) })
      const todo = machines.find((x) => x.stage === stage && x.shot)
      guide.visible = mission.running && !!todo
      if (todo) guide.position.set(todo.x, 3.1 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), todo.z + 0.9)
      guide.rotation.y += dt * 2
      sparks.update(dt); dust(dt, time)
    },
  }
}
