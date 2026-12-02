import * as THREE from 'three'
import { lambert, paintPanel, type Bounds } from '../engine/kit'
import { Carry } from '../engine/carry'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { derange, exitLift } from './common'

// Roof · Drafting Room — the design years (2021–2025) and the tutorial floor.
// Pick up a real poster, turn it over to read who it was for, and hang it in
// front of those people. The artwork is the site's own /design archive.

type PosterId = 'welcome' | 'graduation' | 'guitar' | 'radio'
const POSTERS: { id: PosterId; w: number; h: number; x: number; z: number; yaw: number }[] = [
  { id: 'welcome', w: 478, h: 720, x: -4.7, z: 0.4, yaw: 0.4 },
  { id: 'graduation', w: 540, h: 720, x: -1.9, z: -0.6, yaw: 0.12 },
  { id: 'guitar', w: 720, h: 720, x: 1.9, z: -0.6, yaw: -0.12 },
  { id: 'radio', w: 720, h: 471, x: 4.7, z: 0.4, yaw: -0.4 },
]
const img = (id: string, size: 'sm' | 'lg' = 'sm') => `/design/${id}-${size}.webp`

interface Copy {
  mission: MissionCopy
  pick: string; hang: string; head: string; hint: string; front: string; back: string; turned: string
  objPick: string; objTurn: string; objHang: string
  ok: string; wrong: string; nudge: string; empty: string; hung: string
  posters: Record<PosterId, { title: string; back: string; who: string; done: string }>
  boards: { label: string; title: string; body: string; img: string; alt: string }[]
  look: string; more: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Work', 'Event identities and posters'],
        ['When', '2021 to 2025 · NTUT, Information & Finance Management'],
        ['My role', 'Visual designer for almost every event my department ran'],
        ['The question', 'Every poster answers one thing first: who will stop and look?'],
      ],
      job: 'Four posters are waiting on their easels. Pick one up, turn it over to see who it was made for, and hang it in front of those people. This floor is also where you learn the controls.',
      start: ['Pick up a poster. Then use it on thin air to turn it over; the back says who it was for.'],
      end: 'Same method ever since. First work out who is looking, then what they need to see.',
      real: 'In my work',
      map: [
        ['Turned each poster over before hanging it.', 'Designing from the audience back: who will stop, and what they must understand at a glance.'],
        ['Hung it in front of the right people.', 'The same thinking now clarifies a customer\'s workflow and defines acceptance before any AI is deployed.'],
      ],
      file: 'Before AI, I was doing brand and visual design',
      body: 'While studying at NTUT I designed the visuals for almost every event my department ran. Those event identities and posters were the starting point for the UI/UX work, and later for deploying AI into customer workflows.',
      href: '/en/design/',
      more: [],
    },
    pick: 'Pick up poster', hang: 'Hang it for', head: 'Poster in hand', hint: 'Use it on thin air to turn it over. Use a frame to hang it.',
    front: 'Front', back: 'Back', turned: 'Turned over',
    objPick: 'Pick up a poster from an easel', objTurn: 'Turn the poster over: aim at nothing and use it', objHang: 'Hang it in the frame of the people it was made for',
    ok: 'That is who stops.', wrong: 'These people would walk straight past it.', nudge: 'Turn it over first. The back says who it was made for.', empty: 'An empty frame for', hung: 'On the wall',
    posters: {
      welcome: { title: 'Freshman welcome party', back: 'Made for the freshman welcome party. On the front, a robot throws a punch from a graffiti wall.', who: 'New students', done: 'Freshman welcome party poster.' },
      graduation: { title: 'Farewell to the graduates', back: 'Made for the farewell dinner. On the front, someone in a mortarboard raises a glass at a long table.', who: 'Graduating seniors', done: 'Graduate farewell poster, extended into a raffle ticket.' },
      guitar: { title: 'Guitar club recital', back: 'Made for the guitar club\'s recital. On the front, a goldfish at an underwater gate dreams of a guitar and a key.', who: 'A concert audience', done: 'NTUT guitar club recital poster.' },
      radio: { title: 'Takao English radio show', back: 'Made for a radio programme at NKUST\'s Department of English. Studio photos, in two colourways.', who: 'Radio listeners', done: 'Commissioned poster for an English-language radio show.' },
    },
    boards: [
      { label: 'Event identity', title: 'NTUT IFM Camp, "The Fool"', body: 'The camp is named after the tarot card. The sun facing upward, the pure lotus and the half-foolish jester all carry its meaning. I led the camp and designed its visuals: posters in a dark and a light version, shirts, stickers, badges and cup sleeves from one set of elements.', img: 'fool-board', alt: 'The Fool camp key visual: a sun, lotus and moon emblem in line work' },
      { label: 'Event identity', title: 'Three-department joint camp', body: 'The camp story is set in the Middle Ages, so the key visual is a coat of arms: hand-drawn first, refined in Photoshop, then given an aged texture so it reads like something that survived from that era.', img: 'camp-crest', alt: 'Hand-drawn medieval crest with a knight\'s helm and unicorns' },
    ],
    look: 'Look closer', more: 'See the design archive',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['作品', '活動識別與海報'],
        ['時間', '2021 到 2025 · 北科大資訊與財金管理系'],
        ['我的角色', '包下系上幾乎所有活動的視覺設計'],
        ['要回答的事', '每張海報先回答一件事：誰會停下來看？'],
      ],
      job: '畫架上有四張海報。拿起一張，翻到背面看它是做給誰的，再掛到那群人面前。這一層也是讓你熟悉操作的地方。',
      start: ['拿起一張海報，對著空的地方按使用，就能翻面。背面寫著它是做給誰看的。'],
      end: '方法一直沒變：先弄清楚誰在看，再決定要讓他看懂什麼。',
      real: '在我的工作裡',
      map: [
        ['掛上去之前，先把每張海報翻到背面。', '從觀眾倒推設計：誰會停下來、要讓他一眼看懂什麼。'],
        ['掛到對的那群人面前。', '現在換成先釐清客戶現場的流程、定義驗收標準，再把 AI 部署進去。對象變了，方法沒變。'],
      ],
      file: '進 AI 之前，我在做品牌與視覺',
      body: '大學在北科讀資訊與財金，同時包下系學會幾乎所有活動的視覺。後來做 UI/UX、再到把 AI 部署進客戶現場，起點都是這些活動識別和海報。',
      href: '/zh-tw/design/',
      more: [],
    },
    pick: '拿起海報', hang: '掛給', head: '手上的海報', hint: '對著空的地方使用可以翻面；對著畫框使用就會掛上去。',
    front: '正面', back: '背面', turned: '翻到背面',
    objPick: '從畫架上拿起一張海報', objTurn: '把海報翻面：準星對著空的地方，按使用', objHang: '掛到它要給誰看的那個畫框',
    ok: '這群人會停下來。', wrong: '這群人會直接走過去。', nudge: '先翻面，背面寫著它是做給誰的。', empty: '空畫框，留給', hung: '已經掛上',
    posters: {
      welcome: { title: '看我怎麼制服你', back: '為新生歡迎會做的。正面是塗鴉牆上一個出拳的機器人。', who: '剛入學的新生', done: '新生歡迎會海報。' },
      graduation: { title: '財與你相遇', back: '為送舊活動做的。正面是戴學士帽的人，在長桌前舉杯。', who: '要畢業的學長姐', done: '畢業生送舊活動海報，並延伸成抽獎券。' },
      guitar: { title: '金魚采不會吉行', back: '為吉他社成果發表做的。正面是海底城門前的金魚，想著一把吉他和一支鑰匙。', who: '來聽演出的人', done: '北科采音吉他社成果發表海報。' },
      radio: { title: '打狗英語通', back: '為高科大應英系的廣播節目做的。拼貼錄音室照片，有兩種配色。', who: '廣播聽眾', done: '高科應英系「打狗英語通」廣播節目海報。' },
    },
    boards: [
      { label: '活動識別', title: '北科資財營「愚者」', body: '營隊名稱取自塔羅牌「愚者」。向陽的太陽、純潔的蓮花、似愚非愚的小丑，都在講這張牌的意涵。我是營隊負責人兼美宣設計，同一套元素延伸成深淺兩版海報、營服、貼紙、徽章和杯套。', img: 'fool-board', alt: '「愚者」營隊主視覺：線條構成的太陽、蓮花與星月圖騰' },
      { label: '活動識別', title: '三系聯合宿營', body: '活動故事設定在中世紀，所以主視覺做成一面紋章：先手繪，再用 Photoshop 處理細節，最後刻意加上仿舊材質，讓它看起來像真的從那個年代留下來的東西。', img: 'camp-crest', alt: '手繪中世紀紋章，有騎士頭盔與獨角獸' },
    ],
    look: '看仔細一點', more: '看完整設計作品',
  },
}

export function createDrafting(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const H = 4.8
  const bounds: Bounds = { x0: -7, x1: 7, z0: -7, z1: 7 }
  kit.room(bounds, H, [7, 7], { openTop: true })
  kit.scene.fog = new THREE.Fog(0x000000, 12, 34)

  // --- Glass roof: rafters that stripe the moonlight across the floor, stars beyond ---
  for (let x = -7; x <= 7; x += 1.4) kit.box(0.16, 0.3, 14.4, x, H + 0.1, 0, m.dark)
  for (let z = -6; z <= 6; z += 3) kit.box(14.4, 0.22, 0.16, 0, H + 0.2, z, m.dark)
  const moon = new THREE.DirectionalLight(0xffffff, 1.9)
  moon.position.set(-9, 18, 8); moon.target.position.set(0, 0, -1); moon.castShadow = true
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.001
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 })
  kit.scene.add(moon, moon.target, new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.5))
  const stars = new Float32Array(240 * 3)
  for (let i = 0; i < 240; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.35 + Math.random() * 1.2
    stars.set([Math.cos(a) * Math.cos(e) * 50, Math.sin(e) * 50, Math.sin(a) * Math.cos(e) * 50], i * 3)
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(stars, 3))
  kit.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })))
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }))
  disc.position.set(-22, 34, -20); disc.lookAt(0, 1, 0); kit.scene.add(disc)
  const dust = kit.dust({ x0: -6, x1: 6, y0: 0.4, y1: 4.5, z0: -6, z1: 6 }, 70)

  // --- Studio furniture: drafting tables, stools, a plan chest, rolled paper ---
  for (const [x, z, yaw] of [[-5.2, 4.2, 0.5], [5.2, 4.2, -0.5]] as const) {
    const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = yaw; kit.scene.add(d)
    const top = kit.box(2.2, 0.07, 1.3, 0, 1.05, 0, m.metal, false, d); top.rotation.x = 0.3
    const sheet = kit.box(1.5, 0.01, 0.95, 0, 1.1, 0, m.bright, false, d); sheet.rotation.x = 0.3; sheet.castShadow = false
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.45, 0.45]) kit.box(0.07, 1.05, 0.07, sx, 0.5, sz, m.dark, false, d)
    kit.cyl(0.02, 0.02, 0.9, 0.9, 1.6, -0.3, m.metal, 6, d).rotation.z = 0.3
    kit.cyl(0.05, 0.2, 0.2, 0.7, 2.05, -0.25, m.metal, 10, d)
    const bulb = new THREE.PointLight(0xffffff, 2.4, 4, 1.2); bulb.position.set(0.6, 1.8, -0.1); d.add(bulb)
    kit.cyl(0.22, 0.22, 0.06, 0.2, 0.62, 1.1, m.mid, 12, d); kit.cyl(0.03, 0.2, 0.6, 0.2, 0.3, 1.1, m.dark, 8, d)
    kit.collide(x, z, 2.2, 1.8)
  }
  kit.box(1.1, 1.0, 2.4, -6.4, 0.5, -3.2, m.mid, true)
  for (let i = 0; i < 5; i++) kit.box(0.04, 0.03, 2.1, -5.83, 0.18 + i * 0.19, -3.2, m.dark)
  for (let i = 0; i < 6; i++) { const r = kit.cyl(0.06, 0.06, 1.1, 6.5 - (i % 3) * 0.16, 0.55, -5.9 + Math.floor(i / 3) * 0.2, m.metal, 8); r.rotation.z = 0.08 * (i % 3) }
  kit.cyl(0.35, 0.3, 0.5, 6.4, 0.25, -5.8, m.dark, 12)
  exitLift(g, 0, 6.9, Math.PI)

  // --- Two identity boards on the side walls ---
  const loader = new THREE.TextureLoader()
  const picture = (id: string) => new THREE.MeshBasicMaterial({ map: loader.load(img(id)), fog: false })
  c.boards.forEach((b, i) => {
    const x = i ? 6.9 : -6.9, yaw = i ? -Math.PI / 2 : Math.PI / 2
    const w = i ? 2.2 : 3.2, hh = i ? 2.2 : 1.8
    kit.box(0.1, hh + 0.24, w + 0.24, x, 2.5, 0.4, m.dark)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), picture(b.img)); p.position.set(x - Math.sign(x) * 0.07, 2.5, 0.4); p.rotation.y = yaw; kit.scene.add(p)
    kit.hitbox(1.2, 2.6, w, {
      label: () => `[${g.verb}] ${c.look}`, peek: () => b.title,
      use: () => g.showSheet((root) => root.append(
        h('span', { class: 'label' }, b.label), h('h2', {}, b.title),
        h('img', { class: 'print', src: img(b.img, 'lg'), alt: b.alt }),
        h('p', {}, b.body),
        h('div', { class: 'actions' }, button(t.close, () => g.resume(), 'primary'), h('a', { href: c.mission.href, target: '_blank', rel: 'noopener' }, c.more)),
      )),
    }).position.set(x - Math.sign(x) * 0.5, 2.2, 0.4)
  })

  // --- Posters on easels ---
  const carry = new Carry(g, { head: c.head, hint: c.hint, scale: 0.5, pos: new THREE.Vector3(0.44, -0.12, -1.05) })
  carry.canPick = () => mission.running
  let flipped = false, sawBack = false
  carry.onPick = () => { flipped = false }
  for (const p of POSTERS) {
    const k = 1.35 / Math.max(p.w, p.h), w = p.w * k, hh = p.h * k
    const easel = new THREE.Group(); easel.position.set(p.x, 0, p.z); easel.rotation.y = p.yaw; kit.scene.add(easel)
    for (const sx of [-1, 1]) kit.box(0.06, 2.1, 0.06, sx * 0.42, 1.02, -0.12, m.metal, false, easel).rotation.z = sx * 0.12
    kit.box(0.06, 2.0, 0.06, 0, 0.98, -0.45, m.metal, false, easel).rotation.x = 0.3
    kit.box(1.1, 0.06, 0.16, 0, 0.72, 0, m.mid, false, easel)
    kit.collide(p.x, p.z, 0.9, 0.7)

    const obj = new THREE.Group(); obj.position.set(p.x, 0.78 + hh / 2, p.z); obj.rotation.y = p.yaw; kit.scene.add(obj)
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), picture(`poster-${p.id}`)); front.position.z = 0.012; obj.add(front)
    const back = kit.card(w, hh, 420, (x2, W, HH) => paintPanel(x2, W, HH, c.posters[p.id].who, c.posters[p.id].back, 24, true), obj)
    back.mesh.rotation.y = Math.PI; back.mesh.position.z = -0.012
    kit.box(w + 0.03, hh + 0.03, 0.015, 0, 0, 0, m.dark, false, obj)
    carry.add(p.id, obj, `${c.front} · ${c.posters[p.id].title}`, [1.3, 1.7, 0.5], c.pick)
  }

  // --- Frames on the far wall, one audience each ---
  const hungIn: (PosterId | null)[] = [null, null, null, null]
  const order = derange(POSTERS.map((p) => p.id))
  order.forEach((who, i) => {
    const x = -4.8 + i * 3.2
    kit.box(2.5, 2.5, 0.06, x, 1.95, -6.95, lambert(0x2c2c2c))
    for (const [dx, dy, w, hh] of [[0, 1.28, 2.7, 0.1], [0, -1.28, 2.7, 0.1], [-1.3, 0, 0.1, 2.6], [1.3, 0, 0.1, 2.6]]) kit.box(w, hh, 0.14, x + dx, 1.95 + dy, -6.9, m.metal)
    const plate = kit.card(2.6, 0.62, 520, (x2, W, HH) => {
      x2.fillStyle = '#fff'; x2.fillRect(0, 0, W, HH); x2.fillStyle = '#000'; x2.textAlign = 'center'
      let s = 70; do { x2.font = `800 ${s}px "Big Shoulders Stencil", "Noto Sans TC", "Microsoft JhengHei", sans-serif`; s -= 3 } while (x2.measureText(c.posters[who].who).width > W - 40)
      x2.fillText(c.posters[who].who.toUpperCase(), W / 2, HH / 2 + s * 0.38)
    })
    plate.mesh.position.set(x, 3.72, -6.85)
    if (i % 2 === 0) kit.spot({ x: x + 1.6, y: 4.5, z: -3.6 }, { x: x + 1.6, y: 1.8, z: -7 }, 15, 0.75, false, 9)
    kit.hitbox(2.8, 3.6, 0.8, {
      label: () => hungIn[i] ? c.hung : carry.held ? `[${g.verb}] ${c.hang}: ${c.posters[who].who}` : c.posters[who].who,
      peek: () => hungIn[i] ? c.posters[who].done : '',
      use: () => {
        const it = carry.held
        if (!it) { g.ui.toast(c.posters[who].who, hungIn[i] ? c.posters[who].done : `${c.empty}: ${c.posters[who].who}`); return }
        if (hungIn[i]) return
        if (it.id !== who) { mission.bad(c.posters[it.id as PosterId].title, c.wrong, c.nudge); return }
        hungIn[i] = who
        carry.put(new THREE.Vector3(x, 1.95, -6.82), new THREE.Euler(), 1.6)
        mission.good(c.posters[who].title, c.ok)
        if (hungIn.every(Boolean)) mission.finish()
      },
    }).position.set(x, 2.1, -6.5)
  })
  kit.shadowsOn()

  const mission = new Mission(g, 'roof', c.mission, {
    begin: () => {},
    clear: () => carry.giveBack(),
    achs: ['curator'],
    cleared: () => { if (mission.miss === 0) g.unlock('curator') },
  })

  return {
    id: 'roof', title: t.floors.roof, music: 'roof', bounds: { x0: -6.8, x1: 6.8, z0: -6.8, z1: 6.6 }, spawn: [0, 5, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    useAir() {
      const it = carry.held
      if (!it) return
      flipped = !flipped; if (flipped) sawBack = true
      g.sfx.ui()
      const p = c.posters[it.id as PosterId]
      g.ui.hand(flipped ? p.back : `${c.front} · ${p.title}`, c.head, c.hint)
    },
    objective() {
      if (!mission.running) return t.doneObj
      if (!carry.held) return c.objPick
      return sawBack ? c.objHang : c.objTurn
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) mission.hud([], hungIn.map((x) => x ? true : undefined))
      carry.update(dt)
      if (carry.held) {
        const r = carry.held.obj.rotation
        r.y += ((flipped ? Math.PI - 0.15 : -0.15) - r.y) * Math.min(1, dt * 9)
      }
      dust(dt, time)
    },
  }
}
