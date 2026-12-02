import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, Sparks, lambert, marker, paintPanel, type Bounds } from '../engine/kit'
import { Carry } from '../engine/carry'
import type { Floor, Game } from '../game'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { derange, exitLift, shuffle, fieldNotes } from './common'

// L3 · Lift Shaft — Local Voice Infrastructure Migration. Seven voice lines
// hang from a cloud platform above a running cost meter.
// 1. Build the evaluation pipeline (choose what to measure, then launch it).
// 2. Bring the lines down one at a time: the speaker map says which port each
//    voice belongs to, and every move runs as a canary before the next.
// Boss: contract drift. The last three ports change their plug, and need the
// right adapter before the old line may go in.

type Shape = 'tri' | 'sq' | 'dia'
const GLYPH: Record<Shape | 'cir', string> = { tri: '▲', sq: '■', dia: '◆', cir: '●' }
const LINES = 7
const DRIFT_AT = 4
const COST = 90000

interface Copy {
  mission: MissionCopy
  checks: { t: string; real: boolean; why: string }[]
  evalHead: string; evalSub: string; launch: string; toggle: string; picked: string; notPicked: string
  booth: string; boothPeek: string; boothBody: string
  badPipe: string; badPipeBody: string; pipeNudge: string; running: string; runningBody: string; winner: string; winnerBody: string
  mapHead: string; voice: string; port: string; plug: string; line: string; lineHint: string; pick: string
  canary: string; canaryBody: string; canaryWait: string; canaryWaitBody: string; passed: string; passedBody: string
  wrongPort: string; wrongPortBody: string; portNudge: string
  alarm: string; alarmBody: string; pull: string; pulled: string; pulledBody: string; cascade: string; cascadeBody: string; objPull: string
  drift: string; driftBody: string; driftRadio: string[]
  adapter: string; adapterHint: string; adapterPick: string; fit: string; fitted: string; fittedBody: string; wrongAdapter: string; wrongAdapterBody: string; noAdapter: string; noAdapterBody: string; driftNudge: string; notYet: string
  meter: string; perMonth: string; down: string
  objPipe: string; objRun: string; objLine: string; objPort: string; objCanary: string; objAdapter: string; objFit: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Project', 'Local Voice Infrastructure Migration'],
        ['My role', 'Architecture planner, adapter implementer, API compatibility owner, rollout lead'],
        ['The problem', 'Seven character voices ran on cloud TTS. Good quality, but it cost about NT$90,000 a month and could only speak Chinese.'],
        ['The catch', 'Everything downstream still depended on the old API contract.'],
      ],
      start: ['Look up. Seven voices, and every second they hang there costs money.', 'Dozens of open-source models could replace them. Before you move anything, decide how to compare them.'],
      end: 'Seven lines down, the meter at zero, and nothing above us noticed.',
      real: 'In the migration',
      map: [
        ['Launched an evaluation pipeline instead of listening one by one.', 'Sub-agents ran an automated pipeline that broke audio judgement into cross-checkable metrics across dozens of models.'],
        ['Matched each voice to its port with the speaker map, one canary at a time.', 'Explicit speaker mapping and a phased rollout inside the existing API contract.'],
        ['Fitted an adapter before plugging an old line into a new port.', 'A compatibility layer, so the backend moved from cloud to local while staying invisible to the layers above.'],
      ],
      file: 'Local Voice Infrastructure Migration',
      body: 'A migration from cloud-hosted voice models to local inference, keeping voice quality while improving speed, cost and multilingual flexibility. Seven voice lines\' cloud cost dropped from about NT$90k a month to nearly zero.',
      href: '/en/project/voice-migration/',
      more: [['One voice, more languages.', 'A Chinese-trained voice can now produce English with Taiwanese accent characteristics.']],
    },
    checks: [
      { t: 'Emotional range', real: true, why: '' }, { t: 'Taiwanese accent', real: true, why: '' }, { t: 'Runs on our own hardware', real: true, why: '' },
      { t: 'Nicest demo page', real: false, why: 'A demo page is not the voice.' }, { t: 'Most stars', real: false, why: 'Popular is not the same as right for these characters.' }, { t: 'My gut feeling', real: false, why: 'Gut feeling cannot be repeated across dozens of models.' },
    ],
    evalHead: 'Evaluation', evalSub: 'what will you measure?', launch: 'Launch pipeline', toggle: 'Toggle', picked: 'Measured', notPicked: 'Not measured',
    booth: 'Listening booth', boothPeek: 'Listen to the candidates one by one', boothBody: 'You listened to one model out of dozens. By the third you would have forgotten the first.',
    badPipe: 'Pipeline rejected', badPipeBody: 'It needs exactly the three checks that matter to these characters.', pipeNudge: 'Three checks describe the job: how it feels, how it sounds, and where it has to run.',
    running: 'Pipeline running', runningBody: 'Sub-agents are comparing every candidate on the same checks.', winner: 'Model selected', winnerBody: 'The pipeline surfaced it. Nobody had to guess.',
    mapHead: 'Speaker map', voice: 'Voice', port: 'Port', plug: 'plug', line: 'Voice line', lineHint: 'Find its port on the speaker map, then plug it in.', pick: 'Take down line',
    canary: 'Canary', canaryBody: 'One line is live on local. Watch it before moving the next.', canaryWait: 'Canary still running', canaryWaitBody: 'Moving two at once means not knowing which one broke.', passed: 'Line stable', passedBody: 'Downstream did not notice.',
    wrongPort: 'Wrong speaker', wrongPortBody: 'Downstream would have heard someone else\'s voice.', portNudge: 'The speaker map on the left wall pairs each voice with its port.',
    alarm: 'Canary is failing', alarmBody: 'Downstream hears static. Pull that line out now.', pull: 'Pull it out', pulled: 'Rolled back', pulledBody: 'Caught on one line out of seven. Plug it in again; it was a bad start, not a bad port.', cascade: 'Left in too long', cascadeBody: 'Downstream lost a minute of sound. Watch the canary and pull it the moment it fails.', objPull: 'The canary is failing. Pull the line out of port {p}',
    drift: 'Contract drift', driftBody: 'The new engine changed the plug on the last three ports.', driftRadio: ['There it is. The new engine runs fine, and it broke the contract.', 'Do not force the old plug in. Fit an adapter first: old shape to round.'],
    adapter: 'Adapter', adapterHint: 'Fit it to the port whose voice uses this plug shape.', adapterPick: 'Take adapter', fit: 'Fit adapter', fitted: 'Adapter fitted', fittedBody: 'Old contract on the outside, new engine on the inside.',
    wrongAdapter: 'Wrong shape', wrongAdapterBody: 'The voice that belongs to this port has a different plug.', noAdapter: 'Chain reaction', noAdapterBody: 'The plug does not fit the new port. Everything downstream flickered. Fit an adapter first.', driftNudge: 'Read the map: port, then voice, then that voice\'s plug shape. That is the adapter you need.', notYet: 'Not needed yet',
    meter: 'Cloud cost', perMonth: 'per month', down: 'Downstream',
    objPipe: 'Switch on the three checks that matter, then launch the pipeline', objRun: 'The pipeline is comparing models', objLine: 'Take down a voice line', objPort: 'Check the speaker map, then plug the line into its port', objCanary: 'Wait for the canary to pass', objAdapter: 'Take an adapter, or a line whose port already has one', objFit: 'Fit it to the port whose voice uses that plug shape',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', '本地語音架構遷移'],
        ['我的角色', '架構規劃、Adapter 實作、API 相容性負責人、上線負責人'],
        ['要解決的問題', '七個角色的聲線都掛在雲端 TTS。品質不錯，但一個月大約九萬台幣，而且只能講中文。'],
        ['難的地方', '下游一整串東西，都還依賴舊的 API 合約。'],
      ],
      start: ['抬頭看。七條聲線，掛在那裡的每一秒都在花錢。', '有幾十個開源模型可以取代它們。搬之前，先決定要怎麼比。'],
      end: '七條都下來了，計費表歸零，上層完全沒有感覺。',
      real: '在這次遷移裡',
      map: [
        ['啟動評估管線，而不是一個一個聽。', '調度多個 sub-agent 建立自動化評估管線，把主觀的音質判斷拆成可交叉驗證的指標，在數十個模型間比對。'],
        ['對照 speaker map 接 port，一次只上一條。', '在既有 API 合約的邊界內，明確處理 speaker mapping，並規劃分批上線。'],
        ['舊聲線插進新 port 之前，先裝轉接器。', '加上相容層，讓底層從雲端換到本地，但對上層是無感的。'],
      ],
      file: '本地語音架構遷移',
      body: '從雲端語音模型遷移到本地推論，維持語音品質的同時，改善速度、成本，跟多語言彈性。七條聲線的雲端成本，從月費約九萬台幣砍到幾乎零。',
      href: '/zh-tw/project/voice-migration/',
      more: [['同一個聲音，更多語言。', '一個用中文訓練的聲音，現在可以講出帶台灣腔特色的英文。']],
    },
    checks: [
      { t: '情緒起伏', real: true, why: '' }, { t: '台灣口音', real: true, why: '' }, { t: '本地算力跑得動', real: true, why: '' },
      { t: 'Demo 頁最漂亮', real: false, why: 'Demo 頁不是聲音。' }, { t: '星星數最多', real: false, why: '受歡迎，不等於適合這些角色。' }, { t: '我的直覺', real: false, why: '直覺沒辦法在幾十個模型之間重複一樣的標準。' },
    ],
    evalHead: '評估', evalSub: 'what will you measure?', launch: '啟動管線', toggle: '切換', picked: '要量', notPicked: '不量',
    booth: '試聽間', boothPeek: '把候選模型一個一個聽過', boothBody: '你聽完了幾十個裡面的一個。聽到第三個，就會忘記第一個。',
    badPipe: '管線退回', badPipeBody: '剛好要三項，而且是對這些角色真正重要的三項。', pipeNudge: '三項講的是這份工作：情緒對不對、聽起來對不對、要在哪裡跑。',
    running: '管線運行中', runningBody: 'Sub-agent 正用同一套標準比對每個候選模型。', winner: '模型選定', winnerBody: '是管線跑出來的，不是拍腦袋選的。',
    mapHead: 'Speaker map', voice: '聲線', port: 'Port', plug: '插頭', line: '聲線', lineHint: '在 speaker map 上找到它的 port，插進去。', pick: '取下聲線',
    canary: 'Canary', canaryBody: '一條已經在本地上線。看它穩了，再搬下一條。', canaryWait: 'Canary 還在跑', canaryWaitBody: '一次搬兩條，出事就不知道是哪一條。', passed: '這條穩了', passedBody: '下游完全沒感覺。',
    wrongPort: '講話的人不對', wrongPortBody: '下游會聽到別人的聲音。', portNudge: '左邊牆上的 speaker map，寫了每條聲線對應哪個 port。',
    alarm: 'Canary 出錯了', alarmBody: '下游聽到雜音，馬上把那條線拔出來。', pull: '拔出來', pulled: '已退回', pulledBody: '七條裡只壞了一條，就抓到了。再插一次就好，是啟動沒成功，不是 port 的問題。', cascade: '拔得太慢', cascadeBody: '下游斷了一分鐘的聲音。盯著 canary，一出錯就拔。', objPull: 'Canary 出錯了，把 port {p} 的線拔出來',
    drift: '合約漂移', driftBody: '新引擎把最後三個 port 的插頭換掉了。', driftRadio: ['來了。新引擎自己跑得很好，但它破壞了合約。', '不要硬插。先裝轉接器：舊形狀轉圓形。'],
    adapter: '轉接器', adapterHint: '哪個 port 的聲線用這種插頭，就裝在那個 port。', adapterPick: '拿轉接器', fit: '裝上轉接器', fitted: '轉接器裝好了', fittedBody: '外面還是舊合約，裡面是新引擎。',
    wrongAdapter: '形狀不對', wrongAdapterBody: '屬於這個 port 的聲線，插頭不是這個形狀。', noAdapter: '連鎖反應', noAdapterBody: '插頭跟新 port 不合，下游整串閃了一下。先裝轉接器。', driftNudge: '看 map：先找 port，再看是哪條聲線，再看它的插頭形狀，就知道要哪個轉接器。', notYet: '現在還用不到',
    meter: '雲端費用', perMonth: '每月', down: '下游',
    objPipe: '打開真正重要的三個評估項目，然後啟動管線', objRun: '管線正在比對模型', objLine: '取下一條聲線', objPort: '看 speaker map，把聲線插進對的 port', objCanary: '等 canary 通過', objAdapter: '拿一個轉接器，或拿一條 port 已經裝好轉接器的聲線', objFit: '裝到用這種插頭的聲線所屬的 port',
  },
}

const SPK = ['K2', 'A7', 'M4', 'R9', 'T1', 'H6', 'E3']

export function createShaft(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -9, x1: 9, z0: -8, z1: 9 }
  const H = 26
  kit.room(b, H, [9, 9])
  kit.scene.fog = new THREE.Fog(0x000000, 14, 40)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x141414, 0.24))
  const sparks = new Sparks(kit.scene)

  // --- The shaft: ring beams, ladders, guide rails going up into the dark ---
  for (let y = 5; y < H; y += 3.5) {
    for (const [w, d, x, z] of [[18, 0.3, 0, -7.8], [18, 0.3, 0, 8.8], [0.3, 17, -8.8, 0.5], [0.3, 17, 8.8, 0.5]]) kit.box(w, 0.35, d, x, y, z, m.mid)
  }
  for (const [x, z] of [[-8.5, -7.5], [8.5, -7.5], [-8.5, 8.5], [8.5, 8.5]]) kit.box(0.4, H, 0.4, x, H / 2, z, m.metal)
  for (let y = 0.4; y < 22; y += 0.5) kit.box(0.6, 0.05, 0.05, 8.75, y, 6.6, m.metal).rotation.y = Math.PI / 2
  for (const dz of [-0.3, 0.3]) kit.box(0.05, 22, 0.05, 8.75, 11, 6.6 + dz, m.metal)

  // --- Cloud platform overhead ---
  const cloudY = 15
  const cloud = new THREE.Group(); cloud.position.set(0, cloudY, 1.5); kit.scene.add(cloud)
  for (const [x, y, z, r] of [[0, 0.6, 0, 2.6], [-2.7, 0.3, 0.4, 1.9], [2.7, 0.4, -0.2, 2.0], [-1.2, 0.7, 1.5, 1.7], [1.4, 0.5, 1.5, 1.6], [4.4, 0.1, 0.3, 1.2], [-4.4, 0.1, 0, 1.2]]) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), lambert(0xf2f2f2)); p.position.set(x, y, z); p.scale.y = 0.6; cloud.add(p)
  }
  kit.box(10.5, 0.16, 3.6, 0, -0.6, 0, m.metal, false, cloud)
  const skyLight = new THREE.PointLight(0xffffff, 15, 22, 1); skyLight.position.set(0, cloudY - 4, 5); kit.scene.add(skyLight)

  // --- Who belongs where ---
  const shapes = shuffle<Shape>(['tri', 'tri', 'sq', 'sq', 'sq', 'dia', 'dia'])
  const portOf = derange([0, 1, 2, 3, 4, 5, 6])
  type Port = { i: number; voice: number; done: boolean; drift: boolean; adapter: boolean; x: number; redraw: () => void; lamp: THREE.Mesh }
  const ports: Port[] = []
  const lineAt = (i: number) => new THREE.Vector3(-6 + i * 2, 1.35, 3.4)

  // --- State ---
  let stage: 'pipe' | 'run' | 'move' = 'pipe'
  let runT = 0, canary = 0, canaryPort: Port | null = null, moved = 0, cost = COST, drifted = false
  /** Two of the first lines fail their canary once; `alarm` is the time left to pull it. */
  const faults = new Set([1 + Math.floor(Math.random() * 2), 4 + Math.floor(Math.random() * 2)])
  let alarm = 0, failing = false
  const on = c.checks.map(() => false)
  const order = shuffle(c.checks.map((_, i) => i))

  // --- Evaluation bench (right wall) ---
  const ex = 8.2
  kit.box(1.2, 0.9, 6.6, ex, 0.45, -2.2, m.mid, true)
  const eh = kit.sign(c.evalHead, c.evalSub, 3); eh.position.set(8.8, 3.8, -2.2); eh.rotation.y = -Math.PI / 2
  order.forEach((ci, i) => {
    const z = -4.9 + i * 1.08, ch = c.checks[ci]
    const lever = new THREE.Group(); lever.position.set(ex - 0.2, 0.95, z); kit.scene.add(lever)
    kit.cyl(0.03, 0.03, 0.5, 0, 0.25, 0, m.metal, 6, lever); kit.cyl(0.09, 0.09, 0.12, 0, 0.52, 0, m.bright, 10, lever)
    lever.rotation.z = -0.5
    const card = kit.card(1.02, 0.95, 260, (x, W, HH) => paintPanel(x, W, HH, '', `${ch.t}\n${on[ci] ? '[x]' : '[ ]'}`, 33, on[ci]))
    card.mesh.position.set(8.62, 1.95, z); card.mesh.rotation.y = -Math.PI / 2
    kit.hitbox(1.2, 2.2, 1.04, {
      label: () => stage === 'pipe' ? `[${g.verb}] ${c.toggle}: ${ch.t}` : ch.t,
      peek: () => on[ci] ? c.picked : c.notPicked,
      use: () => {
        if (stage !== 'pipe' || !mission.running) return
        on[ci] = !on[ci]; lever.rotation.z = on[ci] ? 0.5 : -0.5; card.redraw(); g.sfx.ui()
      },
    }).position.set(ex, 1.4, z)
  })
  const go = kit.cyl(0.36, 0.4, 0.24, ex - 0.1, 1.02, 2.2, lambert(0xeeeeee, { emissive: 0x444444 }), 18)
  kit.box(1.2, 0.9, 1.2, ex, 0.45, 2.2, m.dark, true)
  const gs = kit.sign(c.launch, 'compare every candidate', 1.9); gs.position.set(8.8, 2.1, 2.2); gs.rotation.y = -Math.PI / 2
  kit.hitbox(1.4, 1.8, 1.3, { label: () => stage === 'pipe' ? `[${g.verb}] ${c.launch}` : c.evalHead, use: launch }).position.set(ex, 1.1, 2.2)
  // The tempting alternative.
  kit.box(1.5, 2.7, 1.5, 7.8, 1.35, 5.0, m.dark, true); kit.box(1.0, 2.1, 0.06, 7.0, 1.1, 5.0, m.metal).rotation.y = Math.PI / 2
  const bs = kit.sign('LISTENING', 'one at a time', 1.6); bs.position.set(7.0, 2.9, 5.0); bs.rotation.y = -Math.PI / 2
  kit.hitbox(1.9, 2.8, 1.7, { label: () => `[${g.verb}] ${c.booth}`, peek: () => c.boothPeek, use: () => { if (mission.running) mission.elapsed += 20; g.ui.toast(c.booth, c.boothBody) } }).position.set(7.6, 1.4, 5.0)

  function launch() {
    if (stage !== 'pipe' || !mission.running) return
    const wrong = c.checks.find((x, i) => on[i] && !x.real)
    if (wrong || c.checks.some((x, i) => x.real && !on[i])) { mission.bad(c.badPipe, wrong ? wrong.why : c.badPipeBody, c.pipeNudge); return }
    stage = 'run'; runT = 0
    mission.good(c.running, c.runningBody)
  }

  // --- Candidate models: a wall of small boxes the drones sweep ---
  const cells: THREE.Mesh[] = []
  for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) cells.push(kit.box(0.55, 0.4, 0.3, -2.9 + k * 0.64, 6.5 + r * 0.55, -7.6, lambert(0x777777, { emissive: 0x000000 })))
  const drones = [0, 1, 2, 3].map(() => {
    const d = new THREE.Group(); kit.scene.add(d); kit.box(0.3, 0.12, 0.3, 0, 0, 0, m.metal, false, d)
    for (const s of [-1, 1]) kit.box(0.5, 0.02, 0.08, s * 0.2, 0.1, 0, m.bright, false, d)
    d.position.set(0, -5, 0); return d
  })

  // --- Local rack with seven ports (back wall) ---
  kit.box(14.6, 3.2, 0.9, 0, 1.6, -7.4, m.dark, true)
  for (let i = 0; i < 8; i++) kit.box(0.1, 3.2, 0.1, -7.2 + i * 2.06, 1.6, -6.92, m.metal)
  kit.sign('LOCAL', 'inference · our own hardware', 3.6).position.set(-4.9, 4.0, -7.2)
  for (let i = 0; i < LINES; i++) {
    const x = -6.18 + i * 2.06
    const voice = portOf.indexOf(i)
    const p: Port = { i, voice, done: false, drift: false, adapter: false, x, redraw: () => {}, lamp: kit.box(0.3, 0.14, 0.08, x, 2.95, -6.9, m.off) }
    const face = kit.card(1.7, 1.15, 340, (q, W, HH) => {
      const inv = p.done
      q.fillStyle = inv ? '#fff' : '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = inv ? '#000' : '#fff'; q.textAlign = 'center'
      q.font = `800 84px ${CANVAS_STENCIL}`; q.fillText(SPK[i], W / 2, 84)
      q.font = `700 64px ${CANVAS_TYPE}`
      const own = GLYPH[shapes[voice]]
      q.fillText(p.adapter ? `${own}→${GLYPH.cir}` : p.drift ? GLYPH.cir : own, W / 2, 168)
      q.font = `700 24px ${CANVAS_TYPE}`; q.fillText(p.done ? `${c.voice} ${voice + 1}` : c.port, W / 2, 214)
    })
    face.mesh.position.set(x, 2.15, -6.92); p.redraw = face.redraw
    kit.cyl(0.3, 0.3, 0.14, x, 1.15, -6.88, m.metal, 18).rotation.x = Math.PI / 2
    kit.cyl(0.18, 0.18, 0.16, x, 1.15, -6.86, m.off, 18).rotation.x = Math.PI / 2
    kit.hitbox(1.9, 3.0, 1.0, {
      label: () => p === canaryPort && alarm > 0 ? `[${g.verb}] ${c.pull}` : carry.held ? `[${g.verb}] ${carry.held.id.startsWith('ad') ? c.fit + ': ' : ''}${c.port} ${SPK[i]}` : `${c.port} ${SPK[i]}`,
      peek: () => p === canaryPort ? (alarm > 0 ? c.alarm : c.canary) : p.done ? c.passed : p.drift ? (p.adapter ? c.fitted : `${c.plug} ${GLYPH.cir}`) : `${c.plug} ${GLYPH[shapes[voice]]}`,
      use: () => plug(p),
    }).position.set(x, 1.5, -6.6)
    ports.push(p)
  }

  // --- Voice lines hanging from the cloud, and the adapter shelf ---
  const carry = new Carry(g, { head: c.line, hint: c.lineHint, scale: 0.6 })
  const cables: THREE.Mesh[] = []
  const lines = Array.from({ length: LINES }, (_, v) => {
    const at = lineAt(v)
    const o = new THREE.Group(); o.position.copy(at); kit.scene.add(o)
    kit.cyl(0.17, 0.17, 0.5, 0, 0, 0, m.metal, 12, o); kit.cyl(0.1, 0.1, 0.2, 0, 0.34, 0, m.dark, 10, o)
    const tag = kit.card(1.0, 0.62, 300, (q, W, HH) => {
      q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'
      q.font = `800 70px ${CANVAS_STENCIL}`; q.fillText(`${c.voice} ${v + 1}`.toUpperCase(), W / 2, 78, W - 20)
      q.font = `700 76px ${CANVAS_TYPE}`; q.fillText(GLYPH[shapes[v]], W / 2, 160)
    }, o)
    tag.mesh.position.set(0, -0.62, 0.02)
    ;(tag.mesh.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide
    cables.push(kit.cable(new THREE.Vector3(-4.8 + v * 1.6, cloudY - 0.7, 1.5), at.clone().setY(at.y + 0.4), -0.2, 0.045, m.metal))
    return carry.add('v' + v, o, `${c.voice} ${v + 1} · ${c.plug} ${GLYPH[shapes[v]]}`, [1.1, 1.8, 1.1], c.pick, -0.2)
  })
  kit.box(3.6, 0.9, 0.9, -5.6, 0.45, 6.6, m.mid, true)
  const ash = kit.sign(c.adapter, 'old contract · new engine', 2.4); ash.position.set(-5.6, 2.7, 7.4); ash.rotation.y = Math.PI
  ;(['tri', 'sq', 'dia'] as Shape[]).forEach((s, i) => {
    // One of each is enough to teach the idea; any number may be fitted because the shelf refills.
    const o = new THREE.Group(); o.position.set(-6.7 + i * 1.1, 1.1, 6.5); kit.scene.add(o)
    kit.cyl(0.26, 0.26, 0.3, 0, 0, 0, m.metal, 16, o)
    const tag = kit.card(0.9, 0.5, 280, (q, W, HH) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `700 84px ${CANVAS_TYPE}`; q.fillText(`${GLYPH[s]}→${GLYPH.cir}`, W / 2, 106) }, o)
    tag.mesh.position.set(0, 0.46, 0); tag.mesh.rotation.y = Math.PI; (tag.mesh.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide
    tag.mesh.rotation.y = 0
    carry.add('ad-' + s, o, `${c.adapter} ${GLYPH[s]} → ${GLYPH.cir}`, [1.0, 1.2, 0.9], c.adapterPick, 0.2)
  })
  carry.canPick = (it) => {
    if (!mission.running || stage !== 'move') { if (mission.running) g.ui.toast(c.evalHead, c.objPipe); return false }
    if (canary > 0) { mission.bad(c.canaryWait, c.canaryWaitBody, c.objCanary); return false }
    if (it.id.startsWith('ad') && !drifted) { g.ui.toast(c.adapter, c.notYet); return false }
    return true
  }
  carry.onPick = (it) => {
    if (it.id.startsWith('v')) cables[Number(it.id.slice(1))].visible = false
    else g.ui.hand(it.text, c.adapter, c.adapterHint)
  }

  function release() {
    const it = carry.held
    if (!it) return
    carry.giveBack()
    if (it.id.startsWith('v')) setTimeout(() => { cables[Number(it.id.slice(1))].visible = true }, 350)
  }

  function plug(p: Port) {
    const it = carry.held
    if (p === canaryPort && alarm > 0) { rollBack(true); return }
    if (!it) { g.ui.toast(`${c.port} ${SPK[p.i]}`, p === canaryPort ? c.canaryWait : p.done ? c.passed : `${c.plug} ${p.drift ? GLYPH.cir : GLYPH[shapes[p.voice]]}`); return }
    if (p.done) return
    if (it.id.startsWith('ad')) {
      if (p.adapter) return
      if (!p.drift || it.id !== 'ad-' + shapes[p.voice]) { mission.bad(c.wrongAdapter, c.wrongAdapterBody, c.driftNudge); return }
      p.adapter = true; p.redraw(); release()
      mission.good(c.fitted, c.fittedBody)
      return
    }
    const v = Number(it.id.slice(1))
    if (p.voice !== v) { mission.bad(c.wrongPort, c.wrongPortBody, c.portNudge); release(); return }
    if (p.drift && !p.adapter) {
      ports.filter((q) => q.done).forEach((q) => sparks.burst(new THREE.Vector3(q.x, 2.9, -6.7), 14, 3))
      mission.bad(c.noAdapter, c.noAdapterBody, c.driftNudge); release(); return
    }
    carry.put(new THREE.Vector3(p.x, 1.15, -6.6), new THREE.Euler(Math.PI / 2, 0, 0), 0.8)
    lines[v].obj.children.forEach((o) => { if ((o as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) o.visible = false })
    p.done = true; p.redraw(); canary = 3.2 / g.pace; canaryPort = p; alarm = 0; failing = faults.delete(moved)
    g.ui.toast(c.canary, c.canaryBody); g.sfx.pick()
  }

  /** Take the failing line back out; it returns to its place and can be tried again. */
  function rollBack(inTime: boolean) {
    const p = canaryPort
    if (!p) return
    const it = lines[p.voice]
    canaryPort = null; canary = 0; alarm = 0
    p.done = false; p.lamp.material = m.off; p.redraw()
    it.obj.children.forEach((o) => { o.visible = true })
    carry.recall(it); setTimeout(() => { cables[p.voice].visible = true }, 500)
    if (inTime) mission.good(c.pulled, c.pulledBody)
    else { sparks.burst(new THREE.Vector3(p.x, 2.2, -6.6), 80, 5); mission.bad(c.cascade, c.cascadeBody) }
  }

  function settle() {
    const p = canaryPort
    if (!p) return
    canaryPort = null; moved++
    p.lamp.material = m.bright
    mission.good(c.passed, c.passedBody)
    if (moved === DRIFT_AT) {
      drifted = true
      for (const q of ports) if (!q.done) { q.drift = true; q.redraw() }
      g.fx.noise = 0.9; g.player.shake = 0.5; g.sfx.bad()
      g.ui.toast(c.drift, c.driftBody, 'bad'); g.ui.say(c.driftRadio)
    }
    if (moved === LINES) mission.finish()
  }

  // --- Speaker map (left wall) and the meter ---
  kit.box(0.1, 4.0, 4.4, -8.9, 2.5, -2.4, m.dark)
  const map = kit.card(4.2, 3.8, 620, (q, W, HH) => {
    paintPanel(q, W, HH, c.mapHead, '', 34, true)
    q.fillStyle = '#000'; q.font = `700 42px ${CANVAS_TYPE}`
    for (let v = 0; v < LINES; v++) {
      const y = 128 + v * 60
      q.textAlign = 'left'; q.fillText(`${c.voice} ${v + 1}`, 34, y); q.fillText(GLYPH[shapes[v]], 270, y); q.fillText('→', 360, y)
      q.textAlign = 'right'; q.fillText(`${c.port} ${SPK[portOf[v]]}`, W - 34, y)
    }
  })
  map.mesh.position.set(-8.82, 2.5, -2.4); map.mesh.rotation.y = Math.PI / 2
  kit.spot({ x: -5, y: 5.6, z: -2.4 }, { x: -9, y: 2.4, z: -2.4 }, 14, 0.7, false, 9)
  const meter = kit.screen(5, 1.7, [700, 238], (q) => {
    q.fillStyle = '#000'; q.fillRect(0, 0, 700, 238); q.fillStyle = '#fff'; q.textAlign = 'left'
    q.font = `700 32px ${CANVAS_TYPE}`; q.fillText(`${c.meter} · ${c.perMonth}`, 24, 46)
    q.font = `800 150px ${CANVAS_STENCIL}`; q.fillText('NT$' + Math.round(cost).toLocaleString('en-US'), 22, 196, 656)
  }, 0.1)
  meter.mesh.position.set(3.6, 4.6, -7.25); kit.box(5.2, 1.9, 0.2, 3.6, 4.6, -7.4, m.dark)

  kit.spot({ x: 0, y: 9, z: -2.5 }, { x: 0, y: 1, z: -7 }, 30, 0.85)
  kit.spot({ x: 0, y: 11, z: 8 }, { x: 0, y: 0.5, z: 3 }, 17, 0.75)
  kit.spot({ x: 4, y: 7, z: -1.5 }, { x: 8.4, y: 0.8, z: -1.5 }, 13, 0.8)
  const dust = kit.dust({ x0: -8, x1: 8, y0: 1, y1: 14, z0: -6, z1: 8 }, 150)
  exitLift(g, 2.6, 8.9, Math.PI)
  fieldNotes(g, 'l3', [[-8.0, 2.0], [5.4, 7.8], [-2.2, 7.8]])
  kit.shadowsOn()
  const guide = marker(kit.scene)

  const mission = new Mission(g, 'l3', c.mission, {
    begin: () => {},
    step: () => stage !== 'move' ? 0 : drifted ? 2 : 1,
    clear: () => release(),
    achs: ['zero'],
    stats: () => [[`${moved}/${LINES}`, c.voice]],
    cleared: () => { if (mission.miss === 0) g.unlock('zero') },
  })

  return {
    id: 'l3', title: t.floors.l3, music: 'shaft', bounds: { x0: -8.6, x1: 8.6, z0: -7.6, z1: 8.6 }, spawn: [0, 6.8, 0],
    get answers() { return { ...Object.fromEntries(portOf.map((p, v) => [v + 1, SPK[p]])), alarm: alarm > 0 && canaryPort ? SPK[canaryPort.i] : '', canary: canary > 0 ? '1' : '' } },
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    objective() {
      if (!mission.running) return t.doneObj
      if (stage === 'pipe') return c.objPipe
      if (stage === 'run') return c.objRun
      if (alarm > 0 && canaryPort) return c.objPull.replace('{p}', SPK[canaryPort.i])
      if (canary > 0) return c.objCanary
      if (carry.held) return carry.held.id.startsWith('ad') ? c.objFit : c.objPort
      return drifted ? c.objAdapter : c.objLine
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        mission.hud([], ports.map((_, i) => i < moved ? true : undefined))
        if (stage === 'run') {
          runT += dt
          if (runT > 4) {
            stage = 'move'
            cells.forEach((x, i) => (x.material as THREE.MeshLambertMaterial).emissive.setScalar(i === 17 ? 1 : 0))
            mission.good(c.winner, c.winnerBody)
          }
        }
        if (alarm > 0) { alarm -= dt; if (alarm <= 0) rollBack(false) }
        else if (canary > 0) {
          canary -= dt
          if (failing && canary < 1.8 / g.pace) { failing = false; alarm = 7 / g.pace; g.sfx.alarm(); g.fx.noise = 0.5; g.ui.toast(c.alarm, c.alarmBody, 'bad') }
          else if (canary <= 0) { canary = 0; settle() }
        }
      }
      cost += (COST * (1 - moved / LINES) - cost) * Math.min(1, dt * 1.6)
      if (moved === LINES && cost < 60) cost = 0
      drones.forEach((d, i) => {
        if (stage === 'run') {
          d.position.set(Math.sin(time * 2.1 + i * 1.7) * 3, 7.3 + Math.sin(time * 3.3 + i) * 0.9, -6.7)
          cells.forEach((x, k) => { const near = x.position.distanceTo(d.position) < 1.3; if (near) (x.material as THREE.MeshLambertMaterial).emissive.setScalar(0.5 + 0.5 * Math.sin(k + time * 20)) })
        } else if (stage === 'pipe') d.position.set(7.4 + (i % 2) * 0.5, 1.15, 3.1 + Math.floor(i / 2) * 0.5)
        else d.position.y += (9.6 + i * 0.1 - d.position.y) * Math.min(1, dt)
      })
      go.position.y = 1.02 - (stage === 'pipe' ? 0 : 0.1)
      if (canaryPort) canaryPort.lamp.material = Math.sin(time * (alarm > 0 ? 40 : 14)) > 0 ? m.bright : m.off
      cloud.position.y = cloudY + (g.reduceMotion ? 0 : Math.sin(time * 0.5) * 0.12)
      skyLight.intensity = 15 * (0.35 + 0.65 * (1 - moved / LINES))
      carry.update(dt)
      // Arrow on the next thing to touch, never on the answer.
      const free = lines.find((_, v) => !ports[portOf[v]].done)
      guide.visible = mission.running && !carry.held && (alarm > 0 || canary === 0 && (stage === 'pipe' || (stage === 'move' && !!free && !drifted)))
      const gp = alarm > 0 && canaryPort ? new THREE.Vector3(canaryPort.x, 2.4, -6.5) : stage === 'pipe' ? new THREE.Vector3(ex, 3.0, -2.2) : free?.home ?? new THREE.Vector3()
      guide.position.set(gp.x, gp.y + (stage === 'pipe' ? 0 : 1.1) + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), gp.z); guide.rotation.y += dt * 2
      meter.update(dt, time); sparks.update(dt); dust(dt, time)
    },
  }
}
