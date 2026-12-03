import * as THREE from 'three'
import { Sparks, lambert, marker, type AABB, type Bounds, type Platform, type Target } from '../engine/kit'
import { Debris, Glove, type Shot } from '../engine/glove'
import type { Floor, Game } from '../game'
import { fill, type Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, shuffle, fieldNotes } from './common'

// L3 · Lift Shaft — Local Voice Infrastructure Migration, as a movement floor.
// Seven voices hang in a forty metre shaft under a cloud station. The glove
// pulls the player from ring to ring and lets go with the speed kept. Take a
// voice, then drop it into the port at the bottom that carries its mark: from
// up there if the aim is good, or on the way down.
// Rings start to fail and move, then the ports change places (contract drift).
// Boss: the last voice is what holds the station up.

const MARKS = ['▲', '■', '◆', '●', '✚', '★', '♥']
const LINES = 7, DRIFT_AT = 4, COST = 90000, TOP = 40
const MID = new THREE.Vector3(0, 0, 0.5)
const REACH = 16
/** Ports can be aimed at from this far. Higher up, the way to deliver is to jump. */
const THROW = 24

interface Copy {
  mission: MissionCopy
  zip: string; take: string; into: string; voice: string; head: string; hint: string; meter: string; perMonth: string; height: string
  landed: string; landedBody: string; longDrop: string; wrong: string; wrongBody: string; nudge: string; zap: string; zapBody: string
  drift: string; driftBody: string; driftRadio: string[]; weak: string; weakBody: string
  last: string; lastBody: string; lastRadio: string[]; crushed: string; crushedBody: string
  objClimb: string; objTake: string; objDrop: string; objDive: string; objLast: string; objFall: string; statDrop: string; metres: string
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
      start: ['Look up. Seven voices, and every month they hang there costs about NT$90,000.', 'The glove holds your weight. Click a ring and it pulls you in. Bring them down, one at a time.'],
      end: 'Seven lines down, the meter at zero, and nothing above us noticed.',
      real: 'In the migration',
      map: [
        ['Brought the voices down one at a time.', 'A phased rollout. One line moved and proved itself before the next one left the cloud.'],
        ['Dropped each voice only into the port with its own mark.', 'Explicit speaker mapping, inside the existing API contract.'],
        ['Kept delivering while the ports changed places.', 'A compatibility layer, so the backend moved from cloud to local while staying invisible to the layers above.'],
      ],
      file: 'Local Voice Infrastructure Migration',
      body: 'A migration from cloud-hosted voice models to local inference, keeping voice quality while improving speed, cost and multilingual flexibility. Seven voice lines\' cloud cost dropped from about NT$90k a month to nearly zero.',
      href: '/en/project/voice-migration/',
      more: [['Choosing the model.', 'Sub-agents ran an automated pipeline that broke audio judgement into cross-checkable metrics across dozens of models.'], ['One voice, more languages.', 'A Chinese-trained voice can now produce English with Taiwanese accent characteristics.']],
    },
    zip: 'Pull yourself there', take: 'Take voice', into: 'Drop into', voice: 'Voice', head: 'Voice line', hint: 'Find the port with this mark at the bottom. Throw from here, or jump and throw on the way down.', meter: 'Cloud cost', perMonth: 'per month', height: 'Height',
    landed: 'Running locally', landedBody: 'NT${n} a month still up there.', longDrop: '{n} metre drop', wrong: 'Wrong speaker', wrongBody: 'Downstream would have heard someone else\'s voice.', nudge: 'The mark on the voice and the mark in the port have to be the same.', zap: 'Live wire', zapBody: 'The sweeping bar is charged. Wait for it to pass, or go through fast.',
    drift: 'Contract drift', driftBody: 'The new engine moves the ports. They change places whenever the siren goes.', driftRadio: ['There it is. The new engine runs fine, and it broke the contract.', 'Do not trust where a port was. Trust its mark.'], weak: 'Losing power', weakBody: 'The cloud switches off what nobody pays for. Blinking rings will not hold for long.',
    last: 'The station is coming down', lastBody: 'That voice was the last thing holding it up. Jump.', lastRadio: ['Do not climb down. Fall.'], crushed: 'It landed first', crushedBody: 'Jump as soon as you have the voice, and throw on the way down.',
    objClimb: 'Click a ring to pull yourself up to the next voice', objTake: 'Within reach: aim at the voice and click', objDrop: 'Drop it into the port marked {m}', objDive: 'Too high to aim. Jump, and throw into {m} on the way down', objLast: 'One left, right under the cloud station', objFall: 'Jump! Throw it into {m} before the station lands', statDrop: 'longest drop', metres: '{n} m',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', '本地語音架構遷移'],
        ['我的角色', '架構規劃、Adapter 實作、API 相容性負責人、上線負責人'],
        ['要解決的問題', '七個角色的聲線都掛在雲端 TTS。品質不錯，但一個月大約九萬台幣，而且只能講中文。'],
        ['難的地方', '下游一整串東西，都還依賴舊的 API 合約。'],
      ],
      start: ['抬頭看。七條聲線掛在上面，一個月大約九萬台幣。', '手套撐得住你的體重。點一個圓環，它就把你拉過去。一條一條帶下來。'],
      end: '七條都下來了，計費表歸零，上層完全沒有感覺。',
      real: '在這次遷移裡',
      map: [
        ['一次只帶一條聲線下來。', '分批上線。一條搬好、確認穩了，下一條才離開雲端。'],
        ['每條聲線只丟進跟它同記號的 port。', '在既有 API 合約的邊界內，明確處理 speaker mapping。'],
        ['Port 一直換位置，還是照樣送到。', '加上相容層，讓底層從雲端換到本地，但對上層是無感的。'],
      ],
      file: '本地語音架構遷移',
      body: '從雲端語音模型遷移到本地推論，維持語音品質的同時，改善速度、成本，跟多語言彈性。七條聲線的雲端成本，從月費約九萬台幣砍到幾乎零。',
      href: '/zh-tw/project/voice-migration/',
      more: [['怎麼選模型。', '調度多個 sub-agent 建立自動化評估管線，把主觀的音質判斷拆成可交叉驗證的指標，在數十個模型間比對。'], ['同一個聲音，更多語言。', '一個用中文訓練的聲音，現在可以講出帶台灣腔特色的英文。']],
    },
    zip: '把自己拉過去', take: '取下聲線', into: '丟進', voice: '聲線', head: '聲線', hint: '底下找同一個記號的 port。可以從這裡丟，也可以跳下去，在半空中丟。', meter: '雲端費用', perMonth: '每月', height: '高度',
    landed: '改由本地運行', landedBody: '上面每個月還剩 NT${n}。', longDrop: '{n} 公尺高空投遞', wrong: '講話的人不對', wrongBody: '下游會聽到別人的聲音。', nudge: '聲線上的記號，要跟 port 裡的記號一樣。', zap: '被電到了', zapBody: '那根轉動的橫桿帶電。等它掃過去，或快速穿過。',
    drift: '合約漂移', driftBody: '新引擎會移動 port。警報一響，它們就換位置。', driftRadio: ['來了。新引擎自己跑得很好，但它破壞了合約。', '不要相信 port 剛剛在哪裡，相信它的記號。'], weak: '正在斷電', weakBody: '沒人付錢的部分，雲端會關掉。在閃的圓環撐不久。',
    last: '整座站要掉下來了', lastBody: '撐住它的就是那條聲線。跳！', lastRadio: ['不要爬下去，直接跳。'], crushed: '它先落地了', crushedBody: '一拿到聲線就跳，在往下掉的時候丟。',
    objClimb: '點圓環把自己拉上去，去拿下一條聲線', objTake: '搆得到了：瞄準聲線點一下', objDrop: '丟進記號是 {m} 的 port', objDive: '太高瞄不到：跳下去，在半空中丟進 {m}', objLast: '剩最後一條，就在雲端站正下方', objFall: '跳！在整座站落地之前丟進 {m}', statDrop: '最高投遞', metres: '{n} 公尺',
  },
}

interface Ring { pos: THREE.Vector3; home: THREE.Vector3; grp: THREE.Group; light: THREE.Mesh; on: boolean; weak: boolean; moves: boolean; seed: number }
interface Port { mark: number; slot: number; a: number; grp: THREE.Group; done: boolean; box: AABB; top: Platform; redraw: () => void; glow: number; rim: THREE.MeshLambertMaterial }
interface Core { mark: number; obj: THREE.Group; home: THREE.Vector3; state: 'up' | 'hand' | 'loose' | 'done'; cable: THREE.Mesh }

export function createShaft(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -9, x1: 9, z0: -8, z1: 9 }
  const H = TOP + 8
  kit.room(b, H, [9, 9])
  kit.scene.fog = new THREE.Fog(0x000000, 16, 50)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x1c1c1c, 0.34))
  const sparks = new Sparks(kit.scene), debris = new Debris(kit.scene)

  // --- The shaft: ring beams, corner rails, pipes, floor numbers going up into the dark ---
  for (let y = 5; y < H; y += 5) {
    for (const [w, d, x, z] of [[18, 0.4, 0, -7.8], [18, 0.4, 0, 8.8], [0.4, 17, -8.8, 0.5], [0.4, 17, 8.8, 0.5]]) kit.box(w, 0.4, d, x, y, z, m.mid)
    const n = kit.card(2.6, 1.5, 260, (q, W, HH) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '800 130px "Big Shoulders Stencil", Impact, sans-serif'; q.fillText(String(y), W / 2, 122) })
    n.mesh.position.set(0, y + 1.5, -7.94)
    const n2 = new THREE.Mesh(n.mesh.geometry, n.mesh.material); n2.position.set(0, y + 1.5, 8.94); n2.rotation.y = Math.PI; kit.scene.add(n2)
  }
  for (const [x, z] of [[-8.5, -7.5], [8.5, -7.5], [-8.5, 8.5], [8.5, 8.5]]) kit.box(0.5, H, 0.5, x, H / 2, z, m.metal)
  for (const [x, z, r] of [[-8.6, -3, 0.2], [-8.7, -2.4, 0.12], [8.6, 4, 0.24], [8.7, 4.7, 0.12], [8.7, 5.1, 0.12]]) kit.cyl(r, r, H, x, H / 2, z, m.mid, 10)

  // --- Cloud station under the roof ---
  const station = new THREE.Group(); station.position.set(0, TOP + 2.6, 0.5); kit.scene.add(station)
  for (const [x, y, z, r] of [[0, 1.4, 0, 3.4], [-3.4, 1.0, 0.6, 2.6], [3.4, 1.1, -0.4, 2.7], [-1.6, 1.5, 2.6, 2.4], [1.8, 1.2, 2.6, 2.2], [5.6, 0.7, 0.5, 1.7], [-5.6, 0.7, 0, 1.7], [0.6, 1.2, -3, 2.4], [-2.8, 1.0, -2.8, 1.9]]) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), lambert(0xf2f2f2, { emissive: 0x2a2a2a })); p.position.set(x, y, z); p.scale.y = 0.6; station.add(p)
  }
  kit.box(12, 0.3, 0.8, 0, -0.5, -2, m.metal, false, station); kit.box(12, 0.3, 0.8, 0, -0.5, 2, m.metal, false, station)
  for (let x = -5; x <= 5; x += 2) kit.box(0.5, 0.24, 8, x, -0.7, 0, m.mid, false, station)
  const brand = kit.sign('CLOUD', 'NT$ 90,000 a month', 6, station); brand.position.set(0, -0.95, 0); brand.rotation.x = Math.PI / 2
  for (const [x, z] of [[-5, -3], [5, -3], [-5, 4], [5, 4]]) kit.cyl(0.08, 0.08, 8, x, 4, z, m.metal, 6, station)

  // --- Light: pools on the way up, the station bright at the end of it ---
  const skyLight = new THREE.PointLight(0xffffff, 46, 26, 1); skyLight.position.set(0, TOP - 4, 0.5); kit.scene.add(skyLight)
  for (const [x, y, z] of [[-6, 12, 5], [6, 22, -4], [-6, 31, -4]]) { const l = new THREE.PointLight(0xffffff, 12, 17, 1); l.position.set(x, y, z); kit.scene.add(l) }
  kit.spot({ x: 0, y: 13, z: 0.5 }, { x: 0, y: 0, z: 0.5 }, 46, 0.72, true, 26)

  // --- Rings: a double spiral, with a ledge on the wall behind every ring ---
  const rings: Ring[] = [], ledges: { p: Platform; y: number }[] = []
  const at = (a: number, r: number, y: number) => new THREE.Vector3(MID.x + Math.cos(a) * r, y, MID.z + Math.sin(a) * r)
  const N = 11, ringGeo = new THREE.TorusGeometry(0.55, 0.09, 8, 24), eyeGeo = new THREE.OctahedronGeometry(0.24, 0)
  const ringMat = lambert(0xe8e8e8, { emissive: 0x555555 })
  function addRing(i: number, twin: boolean) {
    const a = 0.6 + i * 1.22 + (twin ? Math.PI : 0), y = 4.6 + i * 3.35 + (twin ? 1.3 : 0)
    const home = at(a, 5.0, y), grp = new THREE.Group(); grp.position.copy(home); kit.scene.add(grp)
    const hoop = new THREE.Mesh(ringGeo, ringMat); hoop.rotation.y = -a; grp.add(hoop)
    const light = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); grp.add(light)
    // The arm it hangs from.
    const out = at(a, 8.0, y).sub(home); const arm = kit.box(0.14, 0.14, out.length(), out.x / 2, 0.75, out.z / 2, m.metal, false, grp); arm.lookAt(home.clone().add(out).setY(y + 0.75))
    kit.box(0.08, 0.5, 0.08, 0, 0.6, 0, m.metal, false, grp)
    rings.push({ pos: home.clone(), home, grp, light, on: true, weak: false, moves: false, seed: i * 1.7 + (twin ? 0.8 : 0) })
    ledge(a, y - 0.5, twin ? 2.2 : 3.4)
  }
  function ledge(a: number, top: number, w: number) {
    const q = at(a, 7.3, top), x = Math.max(b.x0 + w / 2, Math.min(b.x1 - w / 2, q.x)), z = Math.max(b.z0 + w / 2, Math.min(b.z1 - w / 2, q.z))
    kit.box(w, 0.22, w, x, top - 0.11, z, m.wall)
    // Lit edges, so a ledge can be read from far below and above.
    for (const s of [-1, 1]) { kit.box(w, 0.1, 0.06, x, top - 0.05, z + s * w / 2, m.bright); kit.box(0.06, 0.1, w, x + s * w / 2, top - 0.05, z, m.bright) }
    for (const s of [-1, 1]) kit.box(0.1, 1.4, 0.1, x + s * (w / 2 - 0.2), top - 0.8, z, m.metal).rotation.z = s * 0.5
    const p: Platform = { x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, top }
    kit.platforms.push(p); ledges.push({ p, y: top })
    return new THREE.Vector3(x, top, z)
  }
  for (let i = 0; i < N; i++) { addRing(i, false); addRing(i, true) }
  // The gantry right under the station.
  kit.box(6, 0.24, 2.4, 0, TOP - 2.12, 0.5, m.mid)
  for (const s of [-1, 1]) kit.box(6, 0.1, 0.06, 0, TOP - 2.05, 0.5 + s * 1.2, m.bright)
  const gantry: Platform = { x0: -3, x1: 3, z0: -0.7, z1: 1.7, top: TOP - 2 }
  kit.platforms.push(gantry); ledges.push({ p: gantry, y: gantry.top })

  // --- Ports: funnels in a circle on the floor ---
  const marks = shuffle([0, 1, 2, 3, 4, 5, 6]), ports: Port[] = []
  const slotA = (s: number) => Math.PI / 2 + Math.PI / LINES + s * Math.PI * 2 / LINES
  const portR = 5.7
  const funnelGeo = new THREE.CylinderGeometry(1.35, 0.8, 0.9, 20, 1, true), funnelMat = lambert(0xb0b0b0, { side: THREE.DoubleSide })
  marks.forEach((mark, slot) => {
    const grp = new THREE.Group(); kit.scene.add(grp)
    const fn = new THREE.Mesh(funnelGeo, funnelMat); fn.position.y = 0.55; grp.add(fn)
    const rim = lambert(0xdddddd, { emissive: 0x000000 }), hoop = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.08, 8, 28), rim); hoop.rotation.x = Math.PI / 2; hoop.position.y = 1.0; grp.add(hoop)
    const p = { mark, slot, a: slotA(slot), grp, done: false, glow: 0, rim } as Port
    const paint = (q: CanvasRenderingContext2D, W: number, HH: number) => {
      q.fillStyle = p.done ? '#000' : '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = p.done ? '#fff' : '#000'; q.textAlign = 'center'
      q.font = `800 ${W * 0.86}px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif`; q.fillText(MARKS[mark], W / 2, HH * 0.8)
    }
    const top = kit.card(1.86, 1.86, 200, paint, grp); top.mesh.rotation.set(-Math.PI / 2, 0, 0); top.mesh.position.y = 0.9
    const front = kit.card(0.95, 0.95, 160, paint, grp); front.mesh.position.set(0, 1.75, 1.25)
    const back = kit.card(0.95, 0.95, 160, paint, grp); back.mesh.position.set(0, 1.75, 1.22); back.mesh.rotation.y = Math.PI
    kit.box(0.06, 0.7, 0.06, 0, 1.1, 1.2, m.metal, false, grp)
    p.redraw = () => { top.redraw(); front.redraw(); back.redraw() }
    p.box = { x0: 0, x1: 0, z0: 0, z1: 0, y1: 0.95 }; p.top = { x0: 0, x1: 0, z0: 0, z1: 0, top: 0.95 }
    kit.colliders.push(p.box); kit.platforms.push(p.top)
    ports.push(p)
  })
  const portPos = (p: Port) => at(p.a, portR, 0.95)
  function seat(p: Port) {
    const q = portPos(p)
    p.grp.position.set(q.x, 0, q.z)
    // Its upright card stands on the wall side and faces the middle.
    p.grp.rotation.y = Math.atan2(q.x - MID.x, q.z - MID.z)
    ;(p.grp.children[2] as THREE.Mesh).rotation.z = 0
    for (const r of [p.box, p.top]) { r.x0 = q.x - 0.95; r.x1 = q.x + 0.95; r.z0 = q.z - 0.95; r.z1 = q.z + 0.95 }
  }
  // Cards face the middle: turn them round once, the group handles the rest.
  for (const p of ports) { const [, , , f, k] = p.grp.children; f.rotation.y = Math.PI; f.position.z = 1.22; k.rotation.y = 0; k.position.z = 1.25; seat(p) }

  // --- Voices ---
  const glove = new Glove(g)
  glove.handHead = c.head; glove.handHint = c.hint
  glove.box = { x0: -8.6, x1: 8.6, z0: -7.6, z1: 8.6, y1: TOP }
  const coreGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.8, 14)
  const cores: Core[] = shuffle([0, 1, 2, 3, 4, 5, 6]).map((mark, v) => {
    const lv = [1, 4, 2, 7, 5, 9][v]
    const L = v === 6 ? null : ledges[lv * 2].p
    const home = L ? new THREE.Vector3((L.x0 + L.x1) / 2, L.top + 2.1, (L.z0 + L.z1) / 2) : new THREE.Vector3(0, TOP + 0.3, 0.5)
    const obj = new THREE.Group(); obj.position.copy(home); kit.scene.add(obj)
    const body = new THREE.Mesh(coreGeo, lambert(0xf4f4f4, { emissive: 0x444444 })); obj.add(body)
    for (const y of [-0.42, 0.42]) kit.cyl(0.36, 0.36, 0.1, 0, y, 0, m.dark, 14, obj)
    for (let k = 0; k < 4; k++) {
      const f = kit.card(0.5, 0.5, 110, (q, W, HH) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `800 ${W * 0.86}px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif`; q.fillText(MARKS[mark], W / 2, HH * 0.8) }, obj)
      f.mesh.rotation.y = k * Math.PI / 2; f.mesh.position.set(Math.sin(k * Math.PI / 2) * 0.32, 0, Math.cos(k * Math.PI / 2) * 0.32)
    }
    const cable = kit.cable(home.clone().setY(TOP + 2), home.clone().setY(home.y + 0.4), 0, 0.03, m.metal)
    return { mark, obj, home, state: 'up', cable }
  })
  const thing = (k: Core) => ({ obj: k.obj, kind: 'core', data: k, grip: 0.5, text: `${c.voice}  ${MARKS[k.mark]}` })

  // --- Live wires: charged bars sweeping the middle of the shaft ---
  const wires = [17.2, 27.4].map((y, i) => {
    const grp = new THREE.Group(); grp.position.set(MID.x, y, MID.z); kit.scene.add(grp)
    kit.cyl(0.25, 0.25, 0.5, 0, 0, 0, m.dark, 10, grp)
    const bar = kit.cyl(0.07, 0.07, 5.2, 2.6, 0, 0, m.bright, 6, grp); bar.rotation.z = Math.PI / 2
    for (let k = 1; k < 5; k++) kit.cyl(0.16, 0.16, 0.12, k * 1.1, 0, 0, m.metal, 8, grp).rotation.z = Math.PI / 2
    kit.cyl(0.05, 0.05, 30, 0, 15, 0, m.dark, 5, grp)
    return { y, grp, a: i * 2, dir: i ? -1 : 1 }
  })
  let zapped = 0

  // --- Meter ---
  let cost = COST, moved = 0, best = 0
  const meter = kit.screen(7, 2.4, [700, 238], (q) => {
    q.fillStyle = '#000'; q.fillRect(0, 0, 700, 238); q.fillStyle = '#fff'; q.textAlign = 'left'
    q.font = '700 32px "Courier Prime", "Noto Serif TC", monospace'; q.fillText(`${c.meter} · ${c.perMonth}`, 24, 46)
    q.font = '800 150px "Big Shoulders Stencil", "Noto Sans TC", Impact, sans-serif'; q.fillText('NT$' + Math.round(cost).toLocaleString('en-US'), 22, 196, 656)
  }, 0.1)
  meter.mesh.position.set(0, 3.1, -7.7); kit.box(7.2, 2.6, 0.2, 0, 3.1, -7.85, m.dark)
  kit.sign('LOCAL', 'inference · our own hardware', 3.4).position.set(-6.6, 2.6, -7.7)

  // --- Speed lines ---
  const SL = 70, slPos = new Float32Array(SL * 6), slOff = Array.from({ length: SL }, () => new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7))
  const slGeo = new THREE.BufferGeometry(); slGeo.setAttribute('position', new THREE.BufferAttribute(slPos, 3))
  const lines = new THREE.LineSegments(slGeo, new THREE.LineBasicMaterial({ color: 0xffffff, fog: false })); lines.frustumCulled = false; lines.visible = false; kit.scene.add(lines)

  const dust = kit.dust({ x0: -8, x1: 8, y0: 1, y1: TOP, z0: -7, z1: 8 }, 260)
  exitLift(g, 0, 8.9, Math.PI)
  fieldNotes(g, 'l3', [[-7.6, -6.6], [7.6, -6.6], [-7.4, 7.6]], () => !!glove.held)
  kit.shadowsOn()
  const guide = marker(kit.scene)
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); rope.visible = false; rope.frustumCulled = false; kit.scene.add(rope)

  // --- State ---
  let ring: Ring | null = null, zipT = 0, swapIn = 9, swapT = -1, fall = -1, crash = 0, rings0 = 0, breath = false
  const drifted = () => moved >= DRIFT_AT
  const mission = new Mission(g, 'l3', c.mission, {
    begin: () => {},
    step: () => moved === 0 ? 0 : moved < DRIFT_AT ? 1 : moved < LINES - 1 ? 2 : 3,
    clear: () => { const k = glove.drop(); k?.obj.removeFromParent(); ring = null; g.player.zip = null; rope.visible = false; fall = -1 },
    achs: ['zero'],
    stats: () => [[`${moved}/${LINES}`, c.voice], [fill(c.metres, { n: String(Math.round(best)) }), c.statDrop]],
    cleared: () => { if (mission.miss === 0) g.unlock('zero') },
  })

  /** Nothing to stand on in between: no grabbing or throwing through ledges. */
  function open(a: THREE.Vector3, q: THREE.Vector3) {
    for (const { p } of ledges) {
      if ((a.y - p.top) * (q.y - p.top) >= 0) continue
      const k = (p.top - a.y) / (q.y - a.y), x = a.x + (q.x - a.x) * k, z = a.z + (q.z - a.z) * k
      if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return false
    }
    return true
  }
  const eye = () => g.camera.position
  const aimPort = () => glove.held ? glove.best(ports, (p) => { const q = portPos(p); return p.done || !open(eye(), q) ? null : { pos: q, r: 1.5 } }, THROW) : null
  const aimRing = () => glove.best(rings, (r) => r.on && r !== ring && open(eye(), r.pos) ? { pos: r.pos, r: 1.5 } : null, REACH)
  // Phased rollout: one voice is released at a time, and not from the bottom up.
  const ready = (k: Core) => (k.state === 'loose' && !!glove.shots.find((s) => s.thing.data === k && (s.still || s.t > 2.5))) || (k.state === 'up' && k === cores[moved])
  const aimCore = () => glove.held ? null : glove.best(cores, (k) => ready(k) && open(eye(), k.obj.position) ? { pos: k.obj.position, r: 1.1 } : null, 8.5)

  function zipTo(r: Ring) {
    ring = r; zipT = 0; rings0++; g.player.zip = r.pos; g.sfx.zip(); g.player.kick(-0.02)
  }
  function letGo(boost: boolean) {
    if (!ring) return
    const r = ring, pl = g.player, mv = g.input.move()
    ring = null; pl.zip = null
    if (!boost) return
    // Always thrown upwards, with time to aim at the next ring. Hands off the keys it ends on the ledge behind; the keys steer it anywhere else.
    const ox = r.pos.x - MID.x, oz = r.pos.z - MID.z, l = Math.hypot(ox, oz) || 1, free = Math.hypot(mv.x, mv.z) < 0.1
    const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw), k = free ? 2.4 : 0
    pl.launch(ox / l * k + (fx * mv.z - fz * mv.x) * 6, 8.6, oz / l * k + (fz * mv.z + fx * mv.x) * 6)
    g.sfx.toss()
  }
  function take(k: Core) {
    const was = k.state
    if (was === 'done' || glove.held) return
    k.state = 'hand'; k.cable.visible = false
    glove.pull(thing(k))
    if (was === 'up') { mission.hit(); g.fx.hold = 0.05; sparks.burst(k.home, 30, 4) }
    if (k === cores[6] && fall < 0) {
      fall = 0; g.player.shake = 0.8; g.sfx.smash(1); g.sfx.thunder(); g.fx.noise = 0.5
      g.ui.toast(c.last, c.lastBody, 'bad'); g.ui.say(c.lastRadio)
    }
  }
  function drop() {
    if (!glove.held || glove.busy || !mission.running) return
    const k = glove.held.data as Core, p = aimPort()
    k.state = 'loose'
    const from = g.player.y, s = glove.fling(30, p ? portPos(p) : null, 0.3)
    if (s) { s.spin.set(6, 2, 0); s.thing.data = k; (s as Shot & { from?: number }).from = from }
  }
  const prompt: Target = { label: () => '', use: () => {} }
  const say = (s: string, use: () => void) => { prompt.label = () => `[${g.verb}] ${s}`; prompt.use = use; return prompt }
  function reach(): Target | null {
    if (!mission.running) return null
    if (glove.held) { const p = aimPort(); if (p) return say(`${c.into} ${MARKS[p.mark]}`, drop) }
    const k = aimCore()
    if (k) return say(`${c.take} ${MARKS[k.mark]}`, () => take(k))
    const r = aimRing()
    return r ? say(c.zip, () => zipTo(r)) : null
  }

  glove.onFly = (s) => {
    if (s.t < 0.05 || s.p.y > 1.5 || s.v.y > 0) return
    const k = s.thing.data as Core
    for (const p of ports) {
      const q = portPos(p)
      if (Math.hypot(s.p.x - q.x, s.p.z - q.z) > 1.35 || s.hit.has(p)) continue
      s.hit.add(p)
      if (p.done) return 'bounce'
      if (p.mark !== k.mark) { mission.bad(c.wrong, c.wrongBody, c.nudge); sparks.burst(q, 40, 5); return 'bounce' }
      deliver(p, k, (s as Shot & { from?: number }).from ?? 0)
      return 'gone'
    }
  }
  function deliver(p: Port, k: Core, from: number) {
    k.state = 'done'; p.done = true; p.redraw(); p.glow = 1; moved++
    const q = portPos(p), d = Math.round(from)
    best = Math.max(best, from)
    sparks.burst(q, 120, 8, 2.4); g.sfx.from(q, () => g.sfx.smash(moved), 60); g.fx.hold = 0.06; g.player.shake = 0.25
    const left = Math.round(COST * (1 - moved / LINES)).toLocaleString('en-US')
    mission.good(d >= 8 ? fill(c.longDrop, { n: String(d) }) : c.landed, fill(c.landedBody, { n: left }))
    if (moved === 2) { weaken(); g.ui.toast(c.weak, c.weakBody, 'bad') } else if (moved === 3 || moved === 5) weaken()
    if (moved === DRIFT_AT) {
      swapIn = 7; g.fx.noise = 0.9; g.player.shake = 0.5; g.sfx.bad()
      g.ui.toast(c.drift, c.driftBody, 'bad'); g.ui.say(c.driftRadio)
    }
    if (moved === LINES) crash = Math.max(crash, 0.01)
  }
  /** The cloud cuts a few more rings. At any height one of the two spirals stays whole. */
  function weaken() {
    const n = moved === 2 ? 0 : moved === 3 ? 1 : 2
    rings.forEach((r, i) => { const lvl = Math.floor(i / 2), twin = i % 2 === 1; if (lvl % 3 === n && twin === (lvl % 2 === 0)) { if (moved === 3) r.moves = true; else r.weak = true } })
  }
  function shuffleSlots() {
    const open = ports.filter((p) => !p.done), slots = open.map((p) => p.slot)
    // Everyone moves one place on: easy to follow with the eyes, useless to remember.
    open.forEach((p, i) => { p.slot = slots[(i + 1) % slots.length] })
    swapT = 0
  }

  return {
    id: 'l3', title: t.floors.l3, music: 'shaft', bounds: { x0: -8.9, x1: 8.9, z0: -7.9, z1: 8.6 }, spawn: [0, 2.6, 0],
    get answers() {
      const v3 = (p: THREE.Vector3) => ({ x: p.x, y: p.y, z: p.z })
      return { field: JSON.stringify({
        held: glove.held && !glove.busy ? { mark: (glove.held.data as Core).mark } : null, zip: !!ring, air: !g.player.grounded, y: g.player.y, fall, swap: swapT >= 0 || (drifted() && swapIn < 1.4),
        rings: rings.filter((r) => r.on).map((r) => ({ ...v3(r.pos), weak: r.weak, free: open(eye(), r.pos) })),
        cores: cores.filter(ready).map((k) => ({ ...v3(k.obj.position), free: open(eye(), k.obj.position) })),
        ports: ports.filter((p) => !p.done).map((p) => ({ ...v3(portPos(p)), mark: p.mark, free: open(eye(), portPos(p)) })),
      }) }
    },
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    reach,
    useAir: () => { if (glove.held) drop() },
    objective() {
      if (!mission.running) return t.doneObj
      const k = glove.held?.data as Core | undefined
      if (k) return fill(fall >= 0 ? c.objFall : g.player.y > THROW - 3 ? c.objDive : c.objDrop, { m: MARKS[k.mark] })
      if (cores.some((q) => ready(q) && q.obj.position.distanceTo(eye()) < 8.5)) return c.objTake
      return moved === LINES - 1 ? c.objLast : c.objClimb
    },
    update(dt, time, active) {
      const pl = g.player
      if (mission.tick(dt, active)) {
        mission.hud([[c.height, fill(c.metres, { n: String(Math.max(0, Math.round(pl.y))) })]], ports.map((_, i) => i < moved ? true : undefined))
        // Drift: a siren, then the ports move on.
        if (drifted() && fall < 0) {
          const before = swapIn
          swapIn -= dt * g.pace
          if (before > 1.4 && swapIn <= 1.4) g.sfx.from(MID, () => g.sfx.alarm(), 60)
          if (swapIn <= 0) { swapIn = 10; shuffleSlots() }
        }
        // Live wires
        zapped -= dt
        for (const w of wires) {
          const dx = pl.pos.x - MID.x, dz = pl.pos.z - MID.z, r = Math.hypot(dx, dz)
          if (zapped > 0 || Math.abs(pl.y + 0.9 - w.y) > 0.95 || r > 5.4) continue
          const ux = Math.cos(w.a), uz = Math.sin(w.a), along = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux)
          if (along > -0.3 && off < 0.5) {
            zapped = 1.5; letGo(false); pl.launch(-ux * 2, -6, -uz * 2)
            sparks.burst(eye(), 80, 7); g.sfx.scream(); g.fx.flash = g.reduceMotion ? 0 : 0.1
            mission.bad(c.zap, c.zapBody, c.zapBody)
          }
        }
        // The station comes down after the last voice is out.
        if (fall >= 0 && crash === 0) {
          fall += dt * g.pace
          const y = TOP + 2.6 - (fall < 1.6 ? Math.sin(fall * 30) * 0.06 : (fall - 1.6) ** 2 * 0.42 + (fall - 1.6) * 1.3)
          station.position.y = y; station.rotation.z = Math.sin(fall * 2) * 0.03
          if (Math.random() < dt * 14) sparks.burst(new THREE.Vector3(Math.random() * 12 - 6, y - 0.8, Math.random() * 10 - 4), 10, 5)
          if (Math.random() < dt * 3) g.sfx.from(station.position, () => g.sfx.creak(), 60)
          // Whoever stays above is carried down with it.
          gantry.off = y - 1 < gantry.top
          if (pl.y + 1.8 > y - 0.9) { pl.vel.y = Math.min(pl.vel.y, -14); pl.y = Math.max(0, y - 2.8); pl.grounded = false }
          if (y <= 2.4) {
            const k = cores[6]
            mission.bad(c.crushed, c.crushedBody, c.crushedBody)
            sparks.burst(station.position, 200, 10); g.sfx.smash(1); g.player.shake = 1
            glove.drop(); for (const s of [...glove.shots]) if (s.thing.data === k) glove.remove(s)
            k.state = 'up'; kit.scene.attach(k.obj); k.obj.position.copy(k.home); k.obj.rotation.set(0, 0, 0); k.obj.scale.setScalar(1); k.cable.visible = true
            fall = -1; station.position.y = TOP + 2.6; station.rotation.z = 0; gantry.off = false
            ring = null; pl.zip = null; pl.pos.set(0, pl.pos.y, 1.2); pl.y = gantry.top; pl.vel.set(0, 0, 0)
          }
        }
        if (crash > 0) {
          // Delivered: let it hit the floor, or the ledge the player stands on, then it is quiet.
          const stop = Math.max(3.2, pl.y + 2.8)
          const before = crash
          crash += dt
          station.position.y = Math.max(stop, station.position.y - dt * (12 + crash * 30))
          if (before < 90 && station.position.y <= stop && (pl.grounded || crash > 3)) {
            crash = 100; g.sfx.smash(6); g.sfx.thunder(); g.player.shake = 1.1; g.fx.hold = 0.12
            sparks.burst(station.position, 240, 12, 2); debris.shatter(station, new THREE.Vector3(0, 0.6, 0), 8)
            mission.finish()
          }
          if (crash < 90 && crash > 3) crash = 4
        }
      }

      // One slow breath on the way down, as the ports come into range.
      if (pl.grounded || ring) breath = false
      else if (!breath && glove.held && pl.vel.y < -11 && pl.y < THROW - 4 && pl.y > 5) { breath = true; g.fx.slow = 0.9 }

      // Reeling in
      if (ring) {
        zipT += dt
        pl.zip = ring.on ? ring.pos : null
        glove.stretch(rope, ring.pos); rope.visible = true
        const d = eye().distanceTo(ring.pos)
        if (!pl.zip) { ring = null } else if (d < 1.7) letGo(true); else if (zipT > 2.2) letGo(false)
      } else rope.visible = false
      if (pl.landed > 9) { g.sfx.thud(Math.min(1, pl.landed / 22)); pl.shake = Math.min(0.6, pl.landed / 40); if (pl.landed > 16) sparks.burst(new THREE.Vector3(pl.pos.x, pl.y + 0.1, pl.pos.z), 60, 9, 0.6) }

      for (const r of rings) {
        if (r.moves) { const a = Math.sin(time * 0.7 + r.seed) * 1.5, dx = r.home.x - MID.x, dz = r.home.z - MID.z, l = Math.hypot(dx, dz); r.pos.set(r.home.x - dz / l * a, r.home.y, r.home.z + dx / l * a); r.grp.position.copy(r.pos) }
        if (r.weak) {
          const ph = (time * 0.32 + r.seed * 0.37) % 1
          r.on = ph < 0.68
          r.light.visible = r.on && (ph < 0.42 || Math.sin(time * 40) > 0)
        }
        r.light.rotation.y += dt * 2
        r.light.scale.setScalar(ring === r ? 2 : 1 + eye().distanceTo(r.pos) * 0.03)
      }
      for (const w of wires) {
        w.a += dt * w.dir * (0.9 + moved * 0.06); w.grp.rotation.y = -w.a
        if (Math.random() < dt * 5) sparks.burst(at(w.a, 1 + Math.random() * 4, w.y), 4, 2)
      }
      if (swapT >= 0) { swapT += dt * 1.1; if (swapT >= 1) swapT = -1 }
      for (const p of ports) {
        let d = slotA(p.slot) - p.a; d = Math.atan2(Math.sin(d), Math.cos(d))
        if (Math.abs(d) > 0.001) { p.a += Math.sign(d) * Math.min(Math.abs(d), dt * 1.6); seat(p) }
        p.glow = Math.max(0, p.glow - dt * 0.8); p.rim.emissive.setScalar(p.glow + (p.done ? 0.5 : swapIn < 1.4 && drifted() && Math.sin(time * 20) > 0 ? 0.6 : 0))
      }
      for (const k of cores) if (k.state === 'up') { k.obj.rotation.y += dt * 0.8; k.obj.position.y = k.home.y + (g.reduceMotion ? 0 : Math.sin(time * 1.3 + k.mark) * 0.08) }
      cost += (COST * (1 - moved / LINES) - cost) * Math.min(1, dt * 1.6)
      if (moved === LINES && cost < 60) cost = 0
      skyLight.intensity = crash > 90 ? 0 : 46 - moved * 4

      // Speed lines
      const v = pl.vel, sp = v.length()
      lines.visible = !g.reduceMotion && sp > 11 && !pl.grounded
      if (lines.visible) {
        const e = eye(), k = Math.min(0.09, (sp - 9) * 0.006)
        slOff.forEach((o, i) => {
          o.addScaledVector(v, -dt)
          for (const ax of ['x', 'y', 'z'] as const) { if (o[ax] > 7) o[ax] -= 14; else if (o[ax] < -7) o[ax] += 14 }
          slPos.set([e.x + o.x, e.y + o.y, e.z + o.z, e.x + o.x + v.x * k, e.y + o.y + v.y * k, e.z + o.z + v.z * k], i * 6)
        })
        slGeo.attributes.position.needsUpdate = true
      }

      // The arrow: the nearest voice, or the port while still learning.
      const held = glove.held?.data as Core | undefined
      const nx = held ? (moved === 0 ? portPos(ports.find((p) => p.mark === held.mark) ?? ports[0]) : null) : cores.filter(ready).sort((x, y) => x.home.y - y.home.y)[0]?.obj.position
      guide.visible = mission.running && !!nx
      if (nx) { const s = 1 + eye().distanceTo(nx) * 0.07; guide.scale.setScalar(s); guide.position.set(nx.x, nx.y + 0.7 + s * 0.35 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), nx.z) }
      guide.rotation.y += dt * 2
      glove.update(dt); debris.update(dt); meter.update(dt, time); sparks.update(dt); dust(dt, time)
      if (rings0 === 1 && moved === 0 && mission.running) g.radioOnce('zip', [t.radio.zip])
    },
  }
}
