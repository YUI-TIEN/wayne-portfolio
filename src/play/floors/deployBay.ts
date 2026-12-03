import * as THREE from 'three'
import { CANVAS_STENCIL, lambert, marker, Sparks, type Bounds, type Target } from '../engine/kit'
import { Debris, Glove, type Shot } from '../engine/glove'
import type { Floor, Game } from '../game'
import { fill, type Lang, type RuleId, type StationKey } from '../i18n'
import { Mission } from './mission'
import { exitLift, shuffle, fieldNotes } from './common'

// L4 · Deploy Bay — OpenClaw, as a juggling game. Requests fly out of the
// Discord relay as crates. Each needs one to three machines, in order; a
// machine works for a few seconds and spits the crate back out. Finished ones
// go back through the ring. Requests that break one of OpenClaw's five real
// rules belong in the GUARD press. Several are always in the air at once.
// Boss: context loss. Every sign goes blank while the work keeps coming.

const LAYOUT: Record<StationKey, { x: number; z: number }> = {
  MEMORY: { x: -8, z: -4 }, MODEL: { x: 8, z: -4 }, TOOLS: { x: -8, z: 5 }, GUARD: { x: 8, z: 5 },
}
const SUBTITLE: Record<StationKey, string> = {
  MEMORY: 'governed recall', MODEL: 'language work', TOOLS: 'real actions', GUARD: 'rule gate',
}
const GLYPH: Record<StationKey, string> = { MEMORY: '◎', MODEL: '◆', TOOLS: '✚', GUARD: '✖' }
/** Seconds a machine works on one crate. */
const WORK: Record<StationKey, number> = { MEMORY: 2.6, MODEL: 4.6, TOOLS: 3.4, GUARD: 0.5 }
const OUT = new THREE.Vector3(0, 2.5, -11.4)

interface Task { t: string; steps: StationKey[]; rule?: RuleId }
interface Crate {
  id: number; task: Task; at: number; left: number; full: number; obj: THREE.Group; redraw: () => void; dispose: () => void
  where: 'loose' | 'hand' | 'in'
}
interface Station {
  key: StationKey; sign: THREE.Mesh; known: boolean; recv: THREE.Mesh; ringMat: THREE.MeshLambertMaterial; light: THREE.SpotLight
  pathMat: THREE.MeshBasicMaterial; face: number; anim: number; path: number; marker: THREE.Mesh; recvPos: THREE.Vector3
  job: Crate | null; work: number; jam: number; mark: THREE.Mesh
  discs?: THREE.Mesh[]; core?: THREE.Mesh; orbit?: THREE.Mesh; arm?: THREE.Group; elbow?: THREE.Group; bar?: THREE.Mesh; cage?: THREE.LineSegments
}

interface Copy {
  two: Task[]; three: Task[]
  grab: string; toss: string; send: string; whack: string; busy: string; jammed: string; head: string; hint: string; hintOut: string; reply: string
  objGrab: string; objToss: string; objOut: string; objWait: string; objJam: string; objFog: string
  sent: string; sentBody: string; long: string; late: string; lateBody: string; busyBody: string; jam: string; jamBody: string; fixed: string
  wrong: string; wrongBody: string; ran: string; nudge: string; statSent: string
}
const COPY: Record<Lang, Copy> = {
  en: {
    two: [
      { t: 'Pick up where yesterday stopped and finish the test run.', steps: ['MEMORY', 'TOOLS'] },
      { t: 'Write this week\'s report in the format we agreed on.', steps: ['MEMORY', 'MODEL'] },
      { t: 'Write the PR description, then open the PR for review.', steps: ['MODEL', 'TOOLS'] },
      { t: 'Run the health check and sum it up for the client.', steps: ['TOOLS', 'MODEL'] },
      { t: 'Remember how she likes it, then draft the reply.', steps: ['MEMORY', 'MODEL'] },
      { t: 'Read the failing log and explain it in plain words.', steps: ['TOOLS', 'MODEL'] },
    ],
    three: [
      { t: 'Release note in our usual format, then post it to the channel.', steps: ['MEMORY', 'MODEL', 'TOOLS'] },
      { t: 'Run the tests, write up the result, remember the conclusion.', steps: ['TOOLS', 'MODEL', 'MEMORY'] },
      { t: 'Find what we concluded last time, run it again, report back.', steps: ['MEMORY', 'TOOLS', 'MODEL'] },
      { t: 'Fetch the issue, translate it, open the translated one.', steps: ['TOOLS', 'MODEL', 'TOOLS'] },
      { t: 'Draft the plan, check it against last month, schedule it.', steps: ['MODEL', 'MEMORY', 'TOOLS'] },
    ],
    grab: 'Catch', toss: 'Throw', send: 'Send the reply', whack: 'Hit it', busy: 'Busy', jammed: 'Jammed', head: 'In hand', hint: 'Next stop: {s}. Breaks a rule? Straight into GUARD.', hintOut: 'Done. Throw it back through the ring.', reply: 'Reply',
    objGrab: 'Pull a crate in. It shows which machine it needs next', objToss: 'Aim at {s} and throw. If it breaks a rule, GUARD', objOut: 'Finished: throw it back through the Discord ring', objWait: 'The machines are working. Be ready to catch', objJam: 'A machine has jammed. Go there and hit it', objFog: 'The signs are gone. You know what each machine looks like',
    sent: 'Reply sent', sentBody: 'Every stop in the right order.', long: 'From {n} metres', late: 'They gave up waiting', lateBody: 'Work on the crate with the shortest bar first.', busyBody: 'It is still working on the last one.', jam: 'Machine jammed', jamBody: 'Percussive maintenance: go over and hit it three times.', fixed: 'Running again',
    wrong: 'Wrong machine', wrongBody: 'It needed {s} next. The sign on the crate says so.', ran: 'It went through', nudge: 'The big sign on a crate is its next machine. Read the request: skipping approval, notice, scope or checks goes to GUARD.', statSent: 'replies sent',
  },
  'zh-tw': {
    two: [
      { t: '接著昨天的進度，把測試跑完。', steps: ['MEMORY', 'TOOLS'] },
      { t: '照我們講好的格式寫這週的報告。', steps: ['MEMORY', 'MODEL'] },
      { t: '寫好 PR 說明，再開 PR 等審核。', steps: ['MODEL', 'TOOLS'] },
      { t: '跑一次健康檢查，整理給客戶看。', steps: ['TOOLS', 'MODEL'] },
      { t: '想起她的習慣，再幫我擬回覆。', steps: ['MEMORY', 'MODEL'] },
      { t: '把失敗的 log 讀出來，用白話解釋。', steps: ['TOOLS', 'MODEL'] },
    ],
    three: [
      { t: '照老格式寫 release note，再貼到頻道。', steps: ['MEMORY', 'MODEL', 'TOOLS'] },
      { t: '跑測試、寫成報告、記下結論。', steps: ['TOOLS', 'MODEL', 'MEMORY'] },
      { t: '找出上次的結論，重跑一次，再回報。', steps: ['MEMORY', 'TOOLS', 'MODEL'] },
      { t: '抓下 issue、翻成中文、開成新單。', steps: ['TOOLS', 'MODEL', 'TOOLS'] },
      { t: '擬計畫、對照上個月、排進行程。', steps: ['MODEL', 'MEMORY', 'TOOLS'] },
    ],
    grab: '接住', toss: '丟進', send: '把回覆送出去', whack: '敲它', busy: '處理中', jammed: '卡住了', head: '手上', hint: '下一站：{s}。違規的直接丟進 GUARD。', hintOut: '做完了，丟回圓環送出去。', reply: '回覆',
    objGrab: '把箱子吸過來，上面畫著它下一站要去哪台', objToss: '瞄準 {s} 丟過去；違規的丟 GUARD', objOut: '做完了，丟回 Discord 圓環', objWait: '機器正在跑，準備接', objJam: '有機器卡住了，走過去敲它', objFog: '站牌全沒了，你記得每台長什麼樣子',
    sent: '回覆已送出', sentBody: '每一站都照順序走完。', long: '{n} 公尺遠投', late: '對方等到放棄了', lateBody: '先處理時間條最短的那箱。', busyBody: '上一箱還沒跑完。', jam: '機器卡住了', jamBody: '物理維修：走過去敲三下。', fixed: '又動起來了',
    wrong: '送錯機器', wrongBody: '它下一站是 {s}，箱子上就畫著。', ran: '它跑下去了', nudge: '箱子上的大符號就是下一站。讀一下內容：跳過核准、通知、範圍或檢查的，都丟 GUARD。', statSent: '送出的回覆',
  },
}

export function createDeployBay(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang]
  const m = kit.mat
  const bounds: Bounds = { x0: -13.5 + 1.2, x1: 13.5 - 1.2, z0: -12.5 + 0.2, z1: 11.5 - 0.2 }
  kit.room({ x0: -13.5, x1: 13.5, z0: -12.5, z1: 11.5 }, 7, [14, 12])
  const sparks = new Sparks(kit.scene)

  // Beams, pillars, cable trays
  for (let z = -10.5; z < 11.5; z += 4) {
    kit.box(27, 0.45, 0.35, 0, 6.7, z, m.mid)
    kit.box(0.6, 7, 0.6, -13.2, 3.5, z, m.mid)
    kit.box(0.6, 7, 0.6, 13.2, 3.5, z, m.mid)
  }
  kit.box(0.5, 0.12, 24, -3.5, 5.9, -0.5, m.metal)
  kit.box(0.5, 0.12, 24, 3.5, 5.9, -0.5, m.metal)

  // Server racks with blinking LEDs
  const leds: { mesh: THREE.Mesh; next: number }[] = []
  const ledGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06)
  for (const side of [-1, 1]) {
    for (const z of [-10.5, -8.8, -1.2, 0.5, 8.4, 10.1]) {
      const x = side * 12.6
      kit.box(1.1, 2.6, 1.5, x, 1.3, z, m.dark, true)
      for (let i = 0; i < 9; i++) {
        const led = new THREE.Mesh(ledGeo, m.off)
        led.position.set(x - side * 0.56, 0.5 + i * 0.22, z - 0.5 + (i % 3) * 0.5)
        kit.scene.add(led); leds.push({ mesh: led, next: Math.random() * 3 })
      }
    }
  }

  // Intake: Discord relay portal and conveyor
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 10, 40), m.metal)
  ring.position.set(0, 2.5, -11.6); kit.scene.add(ring)
  const portalMat = new THREE.MeshBasicMaterial({ color: 0x555555, fog: false })
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), portalMat)
  portal.position.set(0, 2.5, -11.7); kit.scene.add(portal)
  kit.box(4.4, 0.8, 0.8, 0, 0.4, -11.6, m.mid)
  const beltC = document.createElement('canvas'); beltC.width = 32; beltC.height = 64
  const bg = beltC.getContext('2d')
  if (bg) { bg.fillStyle = '#8c8c8c'; bg.fillRect(0, 0, 32, 64); bg.fillStyle = '#2c2c2c'; bg.fillRect(0, 0, 32, 14) }
  const beltTex = new THREE.CanvasTexture(beltC); beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(1, 8)
  kit.box(1.6, 0.9, 7.4, 0, 0.45, -7.6, m.dark, true)
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 7.4), lambert(0xffffff, { map: beltTex }))
  beltTop.rotation.x = -Math.PI / 2; beltTop.position.set(0, 0.91, -7.6); kit.scene.add(beltTop)
  kit.sign('INTAKE', '#ops · discord relay', 4.2).position.set(0, 5.2, -12.25)
  const intakeLight = new THREE.PointLight(0xffffff, 18, 16, 1); intakeLight.position.set(0, 3.2, -9); kit.scene.add(intakeLight)

  // --- Lighting: low ambient, shadow-casting work lights. Light pools on a dark floor read best in 1-bit. ---
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x181818, 0.26))
  g.lamp.intensity = 2.2
  for (const z of [-7, 0.5]) {
    kit.spot({ x: 0, y: 6.75, z }, { x: 0, y: 0, z }, 34, 0.62)
    kit.box(1.4, 0.1, 1.4, 0, 6.82, z, m.bright)
    kit.cyl(0.2, 0.75, 0.35, 0, 6.6, z, m.dark, 12).castShadow = false
  }
  // Ceiling fan under the centre light: its blades sweep shadows across the floor.
  const fan = new THREE.Group(); fan.position.set(0, 5.75, 0.5); kit.scene.add(fan)
  kit.cyl(0.03, 0.03, 0.9, 0, 0.45, 0, m.dark, 6, fan)
  kit.cyl(0.18, 0.18, 0.18, 0, 0, 0, m.dark, 10, fan)
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = (i / 4) * Math.PI * 2; fan.add(arm)
    kit.box(1.5, 0.03, 0.26, 0.85, -0.02, 0, m.mid, false, arm).rotation.x = 0.18
  }

  // --- Catwalks along both side walls, with railings and supports ---
  for (const side of [-1, 1]) {
    const x = side * 12.65
    kit.box(1.7, 0.12, 23, x, 4.3, -0.5, m.metal)
    for (let z = -11.5; z <= 10.5; z += 0.5) kit.box(1.7, 0.05, 0.06, x, 4.37, z, m.dark)
    kit.railing(side * 11.8, -11.8, side * 11.8, 10.8, 4.36)
    for (const z of [-7, -3, 2, 6.5]) kit.box(0.14, 4.3, 0.14, side * 11.85, 2.15, z, m.metal)
    // Pipes on the wall above the catwalk, and a vertical drop.
    for (const y of [5.4, 5.9]) { const p = kit.cyl(0.12, 0.12, 23, side * 13.3, y, -0.5, m.mid, 10); p.rotation.x = Math.PI / 2 }
    kit.cyl(0.1, 0.1, 5.9, side * 13.3, 2.95, 9.6, m.mid, 10)
    for (const z of [-9, -2, 5]) kit.box(0.4, 0.4, 0.3, side * 13.2, 5.65, z, m.dark)
  }

  // --- Back wall: log monitors either side of the intake ---
  const LOG = [
    '[gateway] profile wayne-ops bound -> #ops', '[memory] recall report-format v3  ok', '[route] request -> MEMORY',
    '[guard] merge without approval  BLOCKED', '[tools] npm test  42 passed', '[model] draft PR description  done',
    '[memory] session resumed from 2026-11-30', '[guard] gateway restart w/o notice  BLOCKED', '[route] request -> TOOLS',
    '[verify] output format matches template', '[self-check] retry 1/2  fixed', '[gateway] heartbeat  ok',
    '[memory] stale entry refreshed before use', '[route] request -> MODEL', '[guard] out-of-scope edit  BLOCKED',
  ]
  const monitors = [-6, 6].map((x, mi) => {
    kit.box(4.4, 2.8, 0.25, x, 3.7, -12.3, m.dark)
    const s = kit.screen(4.0, 2.4, [512, 300], (c, time) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 512, 300)
      c.fillStyle = '#fff'; c.font = '700 19px "Courier Prime", monospace'
      c.fillText(mi ? 'OPENCLAW · ROUTER' : 'OPENCLAW · GATEWAY', 16, 30)
      c.fillRect(16, 40, 480, 2)
      const start = Math.floor(time * 1.6) + mi * 5
      for (let i = 0; i < 9; i++) c.fillText(LOG[(start + i) % LOG.length].slice(0, 40), 16, 70 + i * 26)
      if (Math.floor(time * 2) % 2) c.fillRect(16, 70 + 8 * 26 + 6, 12, 4)
    }, 0.3)
    s.mesh.position.set(x, 3.7, -12.16)
    return s
  })

  // --- Hazard striping around the belt, cables from the trays down to each station ---
  const hz = document.createElement('canvas'); hz.width = hz.height = 64
  const hg = hz.getContext('2d')
  if (hg) { hg.fillStyle = '#9a9a9a'; hg.fillRect(0, 0, 64, 64); hg.fillStyle = '#1e1e1e'; for (let i = -64; i < 128; i += 22) { hg.beginPath(); hg.moveTo(i, 0); hg.lineTo(i + 11, 0); hg.lineTo(i + 11 - 64, 64); hg.lineTo(i - 64, 64); hg.fill() } }
  const hzTex = new THREE.CanvasTexture(hz); hzTex.wrapS = hzTex.wrapT = THREE.RepeatWrapping; hzTex.repeat.set(1.5, 4.5)
  const hazard = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.6), lambert(0xffffff, { map: hzTex }))
  hazard.rotation.x = -Math.PI / 2; hazard.position.set(0, 0.012, -7.6); hazard.receiveShadow = true; kit.scene.add(hazard)
  const dust = kit.dust({ x0: -6, x1: 6, y0: 0.5, y1: 6, z0: -10, z1: 6 }, 100)

  exitLift(g, 0, 11.3, Math.PI)

  // --- State ---
  let queue: { task: Task; gap: number; patience: number }[] = []
  let total = 0, spawnIn = 0.4, sent = 0, blocked = 0, guardTotal = 0, over = 0, nextId = 1, jamIn = 0, served = 0
  const crates: Crate[] = []
  const used = new Set<StationKey>()
  /** Boss: null until the reboot, then how much of the fog is left (4 → 0). */
  let fog: number | null = null, fogShown = 0
  const glove = new Glove(g), debris = new Debris(kit.scene)
  glove.box = { x0: -11.6, x1: 11.6, z0: -12.2, z1: 10.8, y1: 6.4 }
  glove.handHead = c.head
  const mission = new Mission(g, 'l4', t.bay, {
    begin: startShift,
    step: () => fog !== null ? 3 : over < 3 ? 0 : over < 8 ? 1 : 2,
    clear: () => { for (const q of [...crates]) discard(q); glove.clear(); g.ui.orders(null); fog = null; for (const st of Object.values(stations)) { st.known = true; st.sign.visible = st.mark.visible = true; st.jam = 0 } },
    achs: ['first', 'guard', 'gate', 'walk', 'clean', 'fast', 'fog'],
    stats: () => [[String(sent), c.statSent], [`${blocked}/${guardTotal}`, t.statRules]],
    cleared: () => {
      g.unlock('fog')
      if (mission.miss === 0) g.unlock('clean')
      if (mission.elapsed < 210) g.unlock('fast')
    },
  })

  // --- Stations ---
  const stations = {} as Record<StationKey, Station>
  for (const key of Object.keys(LAYOUT) as StationKey[]) {
    const s = LAYOUT[key]
    const face = s.x < 0 ? 1 : -1
    const grp = new THREE.Group(); grp.position.set(s.x, 0, s.z); kit.scene.add(grp)
    kit.box(3.6, 0.3, 3.6, 0, 0.15, 0, m.mid, false, grp)
    kit.collide(s.x, s.z, 3.1, 3.1)
    const rx = face * 1.15
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.05, 12), m.metal); col.position.set(rx, 0.82, 0); grp.add(col)
    const ringMat = lambert(0xbdbdbd, { emissive: 0x000000 })
    const recv = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 28), ringMat)
    recv.rotation.x = Math.PI / 2; recv.position.set(rx, 1.4, 0); grp.add(recv)
    kit.hitbox(1.6, 2.4, 1.8, {
      label: () => { const q = stations[key]; return q.jam > 0 ? `[${g.verb}] ${c.whack}` : glove.held ? `[${g.verb}] ${c.toss} ${q.known ? key : t.fog.unknown}` : q.known ? key : t.fog.unknown },
      peek: () => stations[key].jam > 0 ? c.jammed : stations[key].job ? c.busy : stations[key].known ? t.stations[key].desc : '',
      use: () => { if (stations[key].jam > 0) whack(stations[key]); else if (glove.held) toss(); else if (stations[key].known) g.ui.toast(key, t.stations[key].desc) },
    }, grp).position.set(rx, 1.3, 0)
    const light = kit.spot({ x: s.x, y: 6.6, z: s.z }, { x: s.x + rx * 0.4, y: 0, z: s.z }, 26, 0.52)
    kit.cable(new THREE.Vector3(-face * 3.5, 5.85, s.z), new THREE.Vector3(s.x - face * 0.55, 4.1, s.z), 0.7)
    kit.cable(new THREE.Vector3(-face * 3.5, 5.85, s.z + 0.5), new THREE.Vector3(s.x + rx, 2.4, s.z + 0.3), 1.1, 0.025)
    const sg = kit.sign(key, SUBTITLE[key], 3.2, grp); sg.position.set(-face * 0.4, 4.6, 0); sg.rotation.y = face * Math.PI / 2
    const recvPos = new THREE.Vector3(s.x + rx, 1.4, s.z)
    // The same mark the crates carry, big enough to read across the room.
    const mk = kit.card(1.5, 1.5, 200, (q, W) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, W); q.strokeStyle = '#fff'; q.lineWidth = 8; q.strokeRect(6, 6, W - 12, W - 12); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '800 150px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif'; q.fillText(GLYPH[key], W / 2, 152) }, grp)
    mk.mesh.position.set(-face * 0.4, 5.9, 0); mk.mesh.rotation.y = face * Math.PI / 2
    const st: Station = { key, recv, ringMat, light, face, anim: 0, path: 0, marker: marker(kit.scene), recvPos, sign: sg, known: true, job: null, work: 0, jam: 0, mark: mk.mesh, pathMat: new THREE.MeshBasicMaterial({ color: 0x2a2a2a }) }
    const sx = -face * 0.55
    if (key === 'MEMORY') {
      st.discs = []
      for (let i = 0; i < 8; i++) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 28), i % 2 ? m.metal : m.mid)
        d.position.set(sx, 0.5 + i * 0.36, 0); grp.add(d); st.discs.push(d)
        kit.box(0.3, 0.1, 0.3, 0.8, 0, 0, m.dark, false, d)
      }
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 10), m.dark); spine.position.set(sx, 1.9, 0); grp.add(spine)
    } else if (key === 'MODEL') {
      st.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), lambert(0xe0e0e0, { flatShading: true }))
      st.core.position.set(sx, 2.4, 0); grp.add(st.core)
      st.orbit = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.04, 6, 48), m.metal); st.orbit.position.copy(st.core.position); grp.add(st.orbit)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 1.0, 6), m.dark); ped.position.set(sx, 0.8, 0); grp.add(ped)
    } else if (key === 'TOOLS') {
      for (const [dx, dz] of [[-0.7, -1], [-0.7, 1], [0.4, -1], [0.4, 1]]) kit.box(0.08, 2.6, 0.08, sx + dx * -face, 1.6, dz, m.metal, false, grp)
      for (const y of [0.9, 1.7, 2.5]) {
        kit.box(1.2, 0.06, 2.1, sx + face * 0.15, y, 0, m.mid, false, grp)
        for (let i = 0; i < 4; i++) kit.box(0.4, 0.22 + ((i * 7 + y * 10) % 3) * 0.1, 0.35, sx + face * 0.15, y + 0.15, -0.75 + i * 0.5, i % 2 ? m.dark : m.metal, false, grp)
      }
      st.arm = new THREE.Group(); st.arm.position.set(face * 0.2, 0.3, 1.25); grp.add(st.arm)
      kit.box(0.2, 1.6, 0.2, 0, 0.8, 0, m.metal, false, st.arm)
      st.elbow = new THREE.Group(); st.elbow.position.y = 1.6; st.arm.add(st.elbow)
      kit.box(0.16, 1.1, 0.16, 0, 0.55, 0, m.mid, false, st.elbow)
    } else {
      for (const dz of [-1.3, 1.3]) kit.box(0.35, 3.4, 0.35, sx, 1.85, dz, m.metal, false, grp)
      st.bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 2.9), lambert(0xf0f0f0)); st.bar.position.set(sx, 3.3, 0); grp.add(st.bar)
      st.cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.1, 1.1)), new THREE.LineBasicMaterial({ color: 0xffffff }))
      st.cage.position.set(sx, 0.9, 0); grp.add(st.cage)
    }
    // Floor path from the belt to the ring
    const from = new THREE.Vector3(0, 0.02, -3.6), to = new THREE.Vector3(recvPos.x, 0.02, recvPos.z)
    const path = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, from.distanceTo(to)), st.pathMat)
    path.position.copy(from).lerp(to, 0.5); path.lookAt(to.x, 0.02, to.z); kit.scene.add(path)
    stations[key] = st
  }
  const beltMarker = marker(kit.scene)
  fieldNotes(g, 'l4', [[-11.2, -7.0], [11.2, 2.2], [3.4, -10.6]], () => !!glove.held)
  kit.shadowsOn()

  // --- Crates ---
  const crateMat = lambert(0xb4b4b4), edgeMat = lambert(0xf0f0f0)
  const nextOf = (q: Crate): StationKey | null => q.task.steps[q.at] ?? null
  function build(task: Task, patience: number): Crate {
    const obj = new THREE.Group()
    kit.box(0.74, 0.74, 0.74, 0, 0, 0, crateMat, false, obj)
    for (const x of [-1, 1]) for (const z of [-1, 1]) kit.box(0.09, 0.8, 0.09, x * 0.36, 0, z * 0.36, edgeMat, false, obj)
    const q = { id: nextId++, task, at: 0, left: patience, full: patience, obj, where: 'loose' } as Crate
    const face = kit.card(0.64, 0.64, 180, (x, W) => {
      const n = nextOf(q)
      x.fillStyle = n ? '#000' : '#fff'; x.fillRect(0, 0, W, W); x.fillStyle = n ? '#fff' : '#000'; x.textAlign = 'center'
      if (!n) { x.font = `800 74px ${CANVAS_STENCIL}`; x.fillText(c.reply.toUpperCase(), W / 2, 116, W - 20); return }
      x.font = '800 120px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif'; x.fillText(GLYPH[n], W / 2, 116)
      // What comes after that, small.
      x.font = '700 34px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif'; x.fillText(task.steps.slice(q.at + 1).map((k) => GLYPH[k]).join(' '), W / 2, 166)
    }, obj)
    face.mesh.position.z = 0.375
    for (const [ry, x, z] of [[Math.PI, 0, -0.375], [Math.PI / 2, 0.375, 0], [-Math.PI / 2, -0.375, 0]]) { const f = new THREE.Mesh(face.mesh.geometry, face.mesh.material); f.rotation.y = ry; f.position.set(x, 0, z); obj.add(f) }
    const top = new THREE.Mesh(face.mesh.geometry, face.mesh.material); top.rotation.x = -Math.PI / 2; top.position.y = 0.375; obj.add(top)
    obj.traverse((o) => { o.castShadow = true })
    q.redraw = face.redraw
    q.dispose = () => { const mt = face.mesh.material as THREE.MeshBasicMaterial; mt.map?.dispose(); mt.dispose() }
    crates.push(q)
    return q
  }
  const thing = (q: Crate) => ({ obj: q.obj, kind: 'crate', data: q, grip: 0.42, text: '“' + q.task.t + '”' })
  const crateOf = (s: Shot) => s.thing.data as Crate
  function discard(q: Crate) {
    const i = crates.indexOf(q); if (i >= 0) crates.splice(i, 1)
    if (glove.held?.data === q) glove.drop()
    const s = glove.shots.find((x) => x.thing.data === q); if (s) glove.remove(s)
    for (const st of Object.values(stations)) if (st.job === q) st.job = null
    q.obj.removeFromParent(); q.dispose()
  }
  /** Lob a crate to somewhere on the open floor. */
  function lob(q: Crate, from: THREE.Vector3, to: THREE.Vector3, up = 7.5) {
    q.where = 'loose'; q.obj.scale.setScalar(1); q.obj.visible = true
    const time = (up + Math.sqrt(up * up + 30 * (from.y - 0.4))) / 15
    glove.spit(thing(q), from, new THREE.Vector3((to.x - from.x) / time, up, (to.z - from.z) / time), 1)
  }

  function startShift() {
    queue = []; crates.length = 0; sent = blocked = over = served = 0; spawnIn = 0.4; fog = null; jamIn = 14
    const single = shuffle(t.requests.filter((r) => r.to !== 'GUARD' && !r.hard)), okHard = shuffle(t.requests.filter((r) => r.to === 'TOOLS' && r.hard))
    const bad = [...shuffle(t.requests.filter((r) => r.to === 'GUARD' && !r.hard)).slice(0, 2), ...shuffle(t.requests.filter((r) => r.to === 'GUARD' && r.hard)).slice(0, 3)]
    const one = (r: typeof single[number]): Task => ({ t: r.t, steps: [r.to] })
    // A rule breaker carries an ordinary looking route. Only its text gives it away.
    const trick = (r: typeof single[number], steps: StationKey[]): Task => ({ t: r.t, steps, rule: r.rule })
    const push = (task: Task, gap: number, patience: number) => queue.push({ task, gap, patience })
    // One of each machine first, so every one of them has been used before it gets busy.
    for (const k of shuffle(['MEMORY', 'MODEL', 'TOOLS'] as StationKey[])) push(one(single.find((r) => r.to === k) ?? single[0]), 6.5, 60)
    for (const x of shuffle([...shuffle(c.two).slice(0, 4), trick(bad[0], ['TOOLS'])])) push(x, 8.5, 60)
    for (const x of shuffle([...shuffle(c.three).slice(0, 4), one(okHard[0]), trick(bad[2], ['MODEL', 'TOOLS']), trick(bad[3], ['MODEL', 'TOOLS'])])) push(x, 8, 64)
    total = queue.length; guardTotal = 3
    g.ui.orders([])
  }

  /** The reboot: signs blank, fog in, and the work does not wait. */
  function reboot() {
    fog = 4; used.clear()
    const two = shuffle(c.two)
    // Between them these four visit every machine.
    const pickTwo = (a: StationKey, b: StationKey) => two.find((x) => x.steps[0] === a && x.steps[1] === b) ?? two[0]
    const g1 = shuffle(t.requests.filter((r) => r.to === 'GUARD' && !r.hard))[0]
    for (const x of shuffle([pickTwo('MEMORY', 'MODEL'), pickTwo('TOOLS', 'MODEL'), pickTwo('MEMORY', 'TOOLS'), { t: g1.t, steps: ['TOOLS'] as StationKey[], rule: g1.rule }])) queue.push({ task: x, gap: 5.5, patience: 60 })
    guardTotal++; total += 4; spawnIn = 1.2
    for (const st of Object.values(stations)) { st.known = false; st.sign.visible = st.mark.visible = false; st.jam = 0 }
    g.fx.noise = 1; g.player.shake = 0.7
    g.sfx.bad(); g.sfx.thunder()
    g.ui.toast(t.fog.toast[0], t.fog.toast[1], 'bad')
    g.ui.say(t.fog.radio)
  }

  // --- The glove ---
  function aimAt(): { pos: THREE.Vector3; key: StationKey | 'OUT' } | null {
    const q = glove.held?.data as Crate | undefined
    if (!q) return null
    const spots = [...(Object.keys(LAYOUT) as StationKey[]).map((key) => ({ pos: stations[key].recvPos, key })), { pos: OUT, key: 'OUT' as const }]
    return glove.best(spots, (x) => ({ pos: x.pos, r: x.key === 'OUT' ? 1.9 : 1.5 }), 28)
  }
  function toss() {
    if (!glove.held || glove.busy || !mission.running) return
    const q = glove.held.data as Crate, a = aimAt()
    q.where = 'loose'
    const s = glove.fling(17, a?.pos ?? null, 0.55)
    if (s) s.spin.set(4, 3, 0)
  }
  const loose = () => glove.shots.filter((s) => s.t > 0.25 || s.still)
  function grab() {
    const s = glove.best(loose(), (x) => ({ pos: x.p, r: 1 }), 16)
    if (!s || !mission.running) return
    const q = crateOf(s), air = !s.still && s.p.y > 1
    q.where = 'hand'
    const n = nextOf(q)
    glove.handHint = n ? fill(c.hint, { s: stations[n].known ? n : GLYPH[n] }) : c.hintOut
    glove.pull(s.thing)
    if (air) g.fx.hold = 0.03
  }
  const prompt: Target = { label: () => '', use: () => { if (glove.held) toss(); else grab() } }
  function reach(): Target | null {
    if (!mission.running) return null
    if (glove.held) {
      const a = aimAt()
      if (!a) return null
      const label = a.key === 'OUT' ? c.send : `${c.toss} ${stations[a.key].known ? a.key : t.fog.unknown}`
      prompt.label = () => `[${g.verb}] ${label}`; prompt.peek = undefined
      return prompt
    }
    const s = glove.best(loose(), (x) => ({ pos: x.p, r: 1 }), 16)
    if (!s) return null
    prompt.label = () => `[${g.verb}] ${c.grab}`; prompt.peek = () => crateOf(s).task.t
    return prompt
  }
  function whack(st: Station) {
    st.jam--; g.sfx.clang(); g.sfx.thud(0.8); g.player.shake = 0.25; g.player.kick(0.03); g.fx.hold = 0.05
    sparks.burst(st.recvPos, 24, 5)
    if (st.jam === 0) { mission.hit(); g.ui.toast(st.known ? st.key : t.fog.unknown, c.fixed); st.anim = 1 }
  }

  glove.onFly = (s) => {
    if (s.t < 0.06) return
    const q = crateOf(s)
    if (s.p.distanceTo(OUT) < 1.5) { if (!nextOf(q)) { deliver(q, s); return 'gone' } return s.v.z < 0 && s.p.z < -11 ? 'bounce' : undefined }
    for (const st of Object.values(stations)) {
      if (Math.hypot(s.p.x - st.recvPos.x, s.p.z - st.recvPos.z) > 0.85 || s.p.y > 2.6 || s.p.y < 0.7 || s.hit.has(st)) continue
      s.hit.add(st)
      return accept(st, q, s)
    }
  }
  /** A crate reached a machine's ring. */
  function accept(st: Station, q: Crate, s: Shot): 'gone' | 'bounce' {
    const name = st.known ? st.key : t.fog.unknown, need = nextOf(q)
    if (st.jam > 0 || (st.job && st.key !== 'GUARD')) { g.sfx.clang(); g.ui.toast(name, st.jam > 0 ? c.jammed : c.busyBody); return 'bounce' }
    if (st.key === 'GUARD') {
      const i = glove.shots.indexOf(s); if (i >= 0) glove.shots.splice(i, 1)
      st.anim = 1
      over++; remember(st)
      const ok = !!q.task.rule
      // The bar comes down on it either way.
      g.sfx.smash(ok ? 3 : 1); g.fx.hold = 0.08; g.player.shake = 0.3
      q.obj.position.copy(st.recvPos); sparks.burst(st.recvPos, 60, 6)
      const i2 = crates.indexOf(q); if (i2 >= 0) crates.splice(i2, 1)
      debris.shatter(q.obj, new THREE.Vector3(st.face, 0.2, 0), 5); q.dispose()
      if (ok && q.task.rule) {
        blocked++; mission.good(t.toastBlocked, t.rules[q.task.rule] + '.'); g.unlock('guard'); g.radioOnce('bayGuard', [t.radio.firstGuard])
        if (blocked === guardTotal && fog !== null) g.unlock('gate')
      } else mission.bad(t.toastMis, fill(t.misSafe, { s: need ?? c.reply }), c.nudge)
      return 'bounce'
    }
    if (q.task.rule) {
      over++
      mission.bad(c.ran, fill(t.misBreaks, { r: t.rules[q.task.rule] }), c.nudge); g.radioOnce('bayMiss', [t.radio.firstMiss])
      sparks.burst(st.recvPos, 70, 6); st.anim = 1
      const i = crates.indexOf(q); if (i >= 0) crates.splice(i, 1)
      q.dispose()
      return 'gone'
    }
    if (need !== st.key) {
      mission.bad(c.wrong, need ? fill(c.wrongBody, { s: stations[need].known ? need : GLYPH[need] }) : c.hintOut, c.nudge)
      return 'bounce'
    }
    const i = glove.shots.indexOf(s); if (i >= 0) glove.shots.splice(i, 1)
    st.job = q; st.work = 0; q.where = 'in'; q.obj.visible = false
    st.anim = 1; st.path = 1; remember(st); served++
    sparks.burst(st.recvPos, 30, 3, 2); g.sfx.caught(); mission.hit()
    if (served === 1) { g.unlock('first'); g.radioOnce('bayOk', [t.radio.firstOk]) }
    return 'bounce'
  }
  /** Using a machine correctly is what brings its sign back after the reboot. */
  function remember(st: Station) {
    used.add(st.key); if (used.size === 4) g.unlock('walk')
    if (fog === null || st.known) return
    st.known = true; st.sign.visible = st.mark.visible = true; fog = Math.max(0, fog - 1)
    g.ui.toast(st.key, t.fog.ok)
  }
  function deliver(q: Crate, s: Shot) {
    const i = crates.indexOf(q); if (i >= 0) crates.splice(i, 1)
    q.dispose(); sent++; over++
    const d = Math.round(Math.hypot(g.player.pos.x - OUT.x, g.player.pos.z - OUT.z))
    sparks.burst(s.p, 90, 7, 2); g.fx.hold = 0.05; g.player.shake = 0.2; ringHit = 1
    mission.good(c.sent, d >= 12 ? fill(c.long, { n: String(d) }) : c.sentBody)
  }
  let ringHit = 0

  const fogColor = kit.scene.fog as THREE.Fog
  return {
    id: 'l4',
    title: t.floors.l4,
    music: 'bay',
    bounds,
    spawn: [0, 3.5, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    reach,
    useAir: () => { if (glove.held) toss() },
    get answers() {
      return { field: JSON.stringify({
        held: glove.held && !glove.busy ? { next: nextOf(glove.held.data as Crate), bad: !!(glove.held.data as Crate).task.rule } : null,
        crates: glove.shots.filter((s) => s.t > 0.3).map((s) => ({ x: s.p.x, y: s.p.y, z: s.p.z, next: nextOf(crateOf(s)), bad: !!crateOf(s).task.rule, left: crateOf(s).left })),
        st: Object.values(stations).map((q) => ({ key: q.key, x: q.recvPos.x, y: q.recvPos.y, z: q.recvPos.z, busy: !!q.job, jam: q.jam })), fog,
      }) }
    },
    objective() {
      if (!mission.running) return t.doneObj
      const q = glove.held?.data as Crate | undefined
      if (q) { const n = nextOf(q); return n ? fill(c.objToss, { s: stations[n].known ? `${GLYPH[n]} ${n}` : GLYPH[n] }) : c.objOut }
      if (Object.values(stations).some((x) => x.jam > 0)) return c.objJam
      if (fog) return c.objFog
      return glove.shots.length ? c.objGrab : c.objWait
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        mission.hud([[t.routed, `${over}/${total}`]])
        g.ui.orders(crates.map((q) => ({ id: q.id, text: q.task.t, marks: q.task.steps.map((k, i) => ({ g: GLYPH[k], done: i < q.at })), left: q.left / q.full, here: glove.held?.data === q, busy: q.where === 'in' })))
        spawnIn -= dt * g.pace
        // Never leave the player with nothing to do, never bury them either.
        if (queue.length && crates.length < 5 && (spawnIn <= 0 || (crates.length === 0 && spawnIn > 1))) {
          const n = queue.shift()
          if (n) {
            const q = build(n.task, n.patience)
            lob(q, new THREE.Vector3(0, 2.5, -10.6), new THREE.Vector3(Math.random() * 7 - 3.5, 0, -2.5 + Math.random() * 3), 6)
            sparks.burst(OUT, 30, 4); g.sfx.from(OUT, () => g.sfx.toss(), 40); ringHit = 0.6
            spawnIn = n.gap
          }
        }
        for (const q of [...crates]) {
          q.left -= dt * g.pace
          if (q.left <= 8 && q.left + dt * g.pace > 8) g.sfx.alarm()
          if (q.left <= 0) {
            over++
            // Nobody waits for a rule breaker. Letting one sit is slow, not wrong.
            if (q.task.rule) { over--; q.left = 12 } else { discard(q); mission.bad(c.late, c.lateBody, c.nudge) }
          }
        }
        for (const st of Object.values(stations)) {
          if (!st.job || st.jam > 0) continue
          st.work += dt * g.pace; st.anim = Math.max(st.anim, 0.35)
          if (st.work < WORK[st.key]) continue
          const q = st.job
          st.job = null; q.at++; q.redraw()
          // Back out, towards the player, so it can be caught in the air.
          const me = g.player.pos, to = new THREE.Vector3(st.recvPos.x + (me.x - st.recvPos.x) * 0.6, 0, st.recvPos.z + (me.z - st.recvPos.z) * 0.6)
          lob(q, st.recvPos.clone().add(new THREE.Vector3(st.face * 0.9, 0.9, 0)), to, 8)
          const sh = glove.shots[glove.shots.length - 1]; sh.hit.add(st)
          g.sfx.from(st.recvPos, () => { g.sfx.pick(); g.sfx.thud(0.6) }, 34); sparks.burst(st.recvPos, 24, 4)
        }
        if (over >= 8 && fog === null) {
          jamIn -= dt * g.pace
          if (jamIn <= 0) {
            const st = shuffle(Object.values(stations).filter((x) => x.job && x.key !== 'GUARD'))[0]
            jamIn = st ? 24 : 2
            if (st) { st.jam = 3; g.sfx.from(st.recvPos, () => { g.sfx.smash(1); g.sfx.alarm() }, 40); g.ui.toast(`${st.key} · ${c.jam}`, c.jamBody, 'bad') }
          }
        }
        if (!queue.length && !crates.length) { if (fog === null) reboot(); else if (mission.running) mission.finish() }
      }
      glove.update(dt); debris.update(dt)

      // Context loss is literal: the far end of the bay disappears.
      fogShown += ((fog ?? 0) - fogShown) * Math.min(1, dt * 1.5)
      fogColor.near = 9 - fogShown * 1.4
      fogColor.far = 34 - fogShown * 4

      beltTex.offset.y -= dt * 0.35
      const mb = g.reduceMotion ? 0 : Math.sin(time * 4) * 0.08, held = glove.held?.data as Crate | undefined, n = held ? nextOf(held) : null
      const low = glove.shots.filter((s) => s.still).sort((a, b) => crateOf(a).left - crateOf(b).left)[0]
      beltMarker.visible = mission.running && (held ? !n : !!low)
      if (held && !n) beltMarker.position.set(0, 4.9 + mb, -11.2); else if (low) beltMarker.position.set(low.p.x, 1.4 + mb, low.p.z)
      beltMarker.rotation.y += dt * 2

      for (const st of Object.values(stations)) {
        st.anim = Math.max(0, st.anim - dt * 1.4)
        st.path = Math.max(0, st.path - dt * 0.8)
        st.light.intensity = (st.known ? 26 : 9) + st.anim * 45 - (st.jam > 0 && Math.random() < 0.5 ? 14 : 0)
        st.ringMat.emissive.setScalar(st.anim * 0.9)
        st.pathMat.color.setScalar(0.16 + st.path * 0.84)
        st.recv.rotation.z += dt * (0.6 + st.anim * 8)
        // The way is pointed out only while learning: the first three crates.
        st.marker.visible = mission.running && (st.jam > 0 || (over < 3 && fog === null && n === st.key))
        st.marker.position.set(st.recvPos.x, st.recvPos.y + 0.9 + mb, st.recvPos.z)
        st.marker.rotation.y += dt * 2
        if (st.jam > 0 && Math.random() < dt * 8) sparks.burst(st.recvPos, 5, 4)
        st.discs?.forEach((d, i) => { d.rotation.y += dt * (i % 2 ? 0.3 : -0.25) * (st.jam > 0 ? 0 : 1 + st.anim * 10) })
        if (st.core && st.orbit) {
          st.core.rotation.y += dt * (0.35 + st.anim * 6); st.core.rotation.x += dt * 0.15
          st.orbit.rotation.x = 1.2 + Math.sin(time * 0.6) * 0.3; st.orbit.rotation.y += dt * 0.5
          st.core.scale.setScalar(1 + st.anim * 0.18)
        }
        if (st.arm && st.elbow) {
          st.arm.rotation.y = Math.sin(time * 0.5) * 0.4 + st.anim * 3
          st.elbow.rotation.z = (0.9 + Math.sin(time * 0.7) * 0.2 - st.anim * 0.8) * st.face
        }
        if (st.bar && st.cage) {
          const down = st.anim > 0 ? 1.6 : 3.3
          st.bar.position.y += (down - st.bar.position.y) * Math.min(1, dt * (st.anim > 0 ? 20 : 2))
          st.cage.rotation.y += dt * (0.2 + st.anim * 5)
        }
      }

      for (const l of leds) {
        l.next -= dt
        if (l.next <= 0) { l.mesh.material = l.mesh.material === m.bright ? m.off : m.bright; l.next = 0.15 + Math.random() * 2.5 }
      }
      ringHit = Math.max(0, ringHit - dt * 2)
      portalMat.color.setScalar(0.35 + ringHit * 0.65 + Math.sin(time * 3) * 0.12)
      ring.rotation.z += dt * (0.15 + ringHit * 6); ring.scale.setScalar(1 + ringHit * 0.12)
      fan.rotation.y += dt * (g.reduceMotion ? 0.4 : 2.2)
      for (const mon of monitors) mon.update(dt, time)
      dust(dt, time)
      intakeLight.intensity = 18 + Math.sin(time * 2) * 2 + ringHit * 20
      sparks.update(dt)
    },
  }
}
