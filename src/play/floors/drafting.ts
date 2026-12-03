import * as THREE from 'three'
import { lambert, paintPanel, Sparks, type Bounds, type Target } from '../engine/kit'
import { Glove, type Thing } from '../engine/glove'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { derange, exitLift, fieldNotes, shuffle } from './common'

// Roof · Drafting Room — the design years (2021–2025) and the tutorial floor.
// A storm has the windows open and four real posters in the air. Catch one, read
// who it was made for, and throw it onto the wall in front of those people. It
// teaches the glove. The artwork is the site's own /design archive.

type PosterId = 'welcome' | 'graduation' | 'guitar' | 'radio'
const POSTERS: { id: PosterId; w: number; h: number }[] = [
  { id: 'welcome', w: 478, h: 720 }, { id: 'graduation', w: 540, h: 720 }, { id: 'guitar', w: 720, h: 720 }, { id: 'radio', w: 720, h: 471 },
]
/** Frames ride a rail along the wall and come round again. */
const RAIL = 14, GAP = RAIL / 4, FRAME_Y = 2.85
const img = (id: string, size: 'sm' | 'lg' = 'sm') => `/design/${id}-${size}.webp`

interface Copy {
  mission: MissionCopy
  grab: string; draft: string; toss: string; head: string; hint: string; draftHint: string
  objPick: string; objHang: string; objDraft: string
  ok: string; wrong: string; nudge: string; notFinal: string; gust: string; gustBody: string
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
      start: ['Somebody left the roof open. Those are my posters.', 'Take the glove. Aim, click, and it pulls things in. Click again and it throws.'],
      end: 'Same method ever since. First work out who is looking, then what they need to see.',
      real: 'In my work',
      map: [
        ['Read who each poster was for before it left your hand.', 'Designing from the audience back: who will stop, and what they must understand at a glance.'],
        ['Got it in front of the right people while everything was moving.', 'The same thinking now clarifies a customer\'s workflow and defines acceptance before any AI is deployed.'],
      ],
      file: 'Before AI, I was doing brand and visual design',
      body: 'While studying at NTUT I designed the visuals for almost every event my department ran. Those event identities and posters were the starting point for the UI/UX work, and later for deploying AI into customer workflows.',
      href: '/en/design/',
      more: [],
    },
    grab: 'Catch', draft: 'A rough draft', toss: 'Throw to', head: 'On the back', hint: 'Throw it at the frame of those people.', draftHint: 'Not a finished one. Throw it anywhere and catch another.',
    objPick: 'Catch a poster out of the air: aim and click', objHang: 'Throw it at the frame of the people it was made for', objDraft: 'Only a draft. Throw it away and catch a printed poster',
    ok: 'They stopped.', wrong: 'These people walked straight past it.', nudge: 'The card in your hand says who the poster was made for. The wall says who is standing where.', notFinal: 'Only a draft. The wall waits for the finished poster.', gust: 'The wind has the wall', gustBody: 'The frames have started to move.',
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
      start: ['有人沒關天窗。在飛的那些是我的海報。', '手套給你。瞄準、點一下，就會把東西吸過來；再點一下就丟出去。'],
      end: '方法一直沒變：先弄清楚誰在看，再決定要讓他看懂什麼。',
      real: '在我的工作裡',
      map: [
        ['丟出去之前，先看清楚每張是做給誰的。', '從觀眾倒推設計：誰會停下來、要讓他一眼看懂什麼。'],
        ['在什麼都在動的時候，送到對的那群人面前。', '現在換成先釐清客戶現場的流程、定義驗收標準，再把 AI 部署進去。對象變了，方法沒變。'],
      ],
      file: '進 AI 之前，我在做品牌與視覺',
      body: '大學在北科讀資訊與財金，同時包下系學會幾乎所有活動的視覺。後來做 UI/UX、再到把 AI 部署進客戶現場，起點都是這些活動識別和海報。',
      href: '/zh-tw/design/',
      more: [],
    },
    grab: '抓住', draft: '草稿', toss: '丟給', head: '背面寫著', hint: '丟到那群人的畫框上。', draftHint: '這張還沒完成。隨便丟掉，再抓一張。',
    objPick: '在空中抓下一張海報：瞄準，點一下', objHang: '丟到它要給誰看的那個畫框', objDraft: '只是草稿，丟掉它，去抓印好的海報',
    ok: '他們停下來了。', wrong: '這群人直接走過去了。', nudge: '手上的卡片寫著這張是做給誰的，牆上寫著誰站在哪裡。', notFinal: '這只是草稿，牆上等的是完成的那張。', gust: '風把牆也吹動了', gustBody: '畫框開始移動。',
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
  const H = 5.9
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

  // --- Frames on a rail along the far wall, one audience each ---
  kit.box(14, 0.1, 0.06, 0, 4.2, -6.95, m.metal); kit.box(14, 0.12, 0.2, 0, 1.36, -6.85, m.metal)
  interface Frame { who: PosterId; grp: THREE.Group; at: number; done: boolean; crowd: { p: THREE.Group; off: number; seed: number }[]; pop: number }
  let shift = 0, speed = 0
  const railX = (at: number) => ((at + shift) % RAIL + RAIL) % RAIL - RAIL / 2
  const frames: Frame[] = derange(POSTERS.map((p) => p.id)).map((who, i) => {
    const grp = new THREE.Group(); grp.position.set(0, FRAME_Y, -6.8); kit.scene.add(grp)
    kit.box(2.5, 2.5, 0.06, 0, 0, -0.12, lambert(0x2c2c2c), false, grp)
    for (const [dx, dy, w, hh] of [[0, 1.28, 2.7, 0.1], [0, -1.28, 2.7, 0.1], [-1.3, 0, 0.1, 2.6], [1.3, 0, 0.1, 2.6]]) kit.box(w, hh, 0.14, dx, dy, -0.05, m.metal, false, grp)
    const plate = kit.card(2.6, 0.58, 520, (x2, W, HH) => {
      x2.fillStyle = '#fff'; x2.fillRect(0, 0, W, HH); x2.fillStyle = '#000'; x2.textAlign = 'center'
      let z = 70; do { x2.font = `800 ${z}px "Big Shoulders Stencil", "Noto Sans TC", "Microsoft JhengHei", sans-serif`; z -= 3 } while (x2.measureText(c.posters[who].who).width > W - 40)
      x2.fillText(c.posters[who].who.toUpperCase(), W / 2, HH / 2 + z * 0.38)
    }, grp)
    plate.mesh.position.set(0, 1.68, 0.12)
    // The people it is for, walking past until there is something to stop for.
    const crowd = [0, 1, 2].map((k) => { const p = kit.person(0, -5.5 + k * 0.35, 0, 0.8 + (k % 2) * 0.06); kit.colliders.pop(); return { p, off: (k - 1) * 0.75, seed: i * 2 + k * 1.3 } })
    return { who, grp, at: i * GAP + GAP / 2, done: false, crowd, pop: 0 }
  })
  for (const x of [-3.4, 3.4]) kit.spot({ x, y: 5.6, z: -2.8 }, { x, y: 2.6, z: -7 }, 22, 0.95, false, 10)

  // --- Everything the wind has: four printed posters, and drafts that are not ---
  const sparks = new Sparks(kit.scene), glove = new Glove(g)
  glove.box = { x0: -6.8, x1: 6.8, z0: -6.75, z1: 6.6, y1: 5.4 }; glove.handHead = c.head
  interface Sheet { thing: Thing; id: PosterId | null; seed: number; out: boolean; state: 'fly' | 'hand' | 'shot' | 'up'; rejoin: number }
  const sheets: Sheet[] = []
  const add = (id: PosterId | null, w: number, hh: number, i: number) => {
    const obj = new THREE.Group(); kit.scene.add(obj)
    if (id) {
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), picture(`poster-${id}`)); front.position.z = 0.012; obj.add(front)
      const back = kit.card(w, hh, 420, (x2, W, HH) => paintPanel(x2, W, HH, c.posters[id].who, c.posters[id].back, 24, true), obj)
      back.mesh.rotation.y = Math.PI; back.mesh.position.z = -0.012
      kit.box(w + 0.05, hh + 0.05, 0.015, 0, 0, 0, m.bright, false, obj)
    } else {
      for (const f of [0, Math.PI]) {
        const k = kit.card(w, hh, 160, (q, W, HH) => {
          q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.strokeStyle = '#000'; q.lineWidth = 3
          // Construction lines of something that never got further.
          q.beginPath(); q.arc(W * (0.35 + (i % 3) * 0.15), HH * 0.4, W * 0.24, 0, 7); q.moveTo(10, HH * 0.7); q.lineTo(W - 10, HH * (0.6 + (i % 2) * 0.2)); q.moveTo(W * 0.2, 10); q.lineTo(W * 0.75, HH - 10); q.stroke()
        }, obj)
        k.mesh.rotation.y = f; k.mesh.position.z = f ? -0.004 : 0.004
      }
    }
    const p = id ? c.posters[id] : null
    sheets.push({ thing: { obj, kind: id ?? 'draft', grip: 0.5, text: p ? p.back : c.draft }, id, seed: i * 1.37, out: !!id && i === 0, state: 'fly', rejoin: 1 })
  }
  shuffle(POSTERS).forEach((p, i) => { const k = 1.5 / Math.max(p.w, p.h); add(p.id, p.w * k, p.h * k, i) })
  for (let i = 0; i < 7; i++) add(null, 0.62, 0.86, 4 + i)
  // Scraps, only for the eye.
  const scraps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 46), mtx = new THREE.Object3D()
  scraps.frustumCulled = false; kit.scene.add(scraps)

  fieldNotes(g, 'roof', [[-6.1, 2.6], [6.1, 2.6], [5.9, -3.4]], () => !!glove.held)
  kit.shadowsOn()

  let hung = 0, gust = 0, nextGust = 3, wind = 0
  const mission = new Mission(g, 'roof', c.mission, {
    begin: () => {},
    step: () => hung === 0 ? (glove.held ? 1 : 0) : hung < 2 ? 1 : 2,
    clear: () => { const x = glove.drop(); x?.obj.removeFromParent() },
    achs: ['curator'],
    cleared: () => { if (mission.miss === 0) g.unlock('curator') },
  })

  const sheetOf = (x: Thing) => sheets.find((q) => q.thing === x)
  /** Where the wind has a sheet right now. */
  function path(q: Sheet, out: THREE.Vector3) {
    const w = wind * (q.id ? 0.5 : 0.62) + q.seed * 2.1
    return out.set(Math.sin(w) * 4.6 + Math.sin(w * 2.3 + q.seed) * 0.9, 1.95 + Math.sin(w * 1.7 + q.seed) * 0.85 + (q.id ? 0 : 0.2), -0.6 + Math.cos(w) * 3.1)
  }
  const catchable = () => sheets.filter((q) => (q.state === 'fly' && (!q.id || q.out)) || (q.state === 'shot' && !!glove.shots.find((x) => x.thing === q.thing && (x.still || x.t > 0.7))))
  const aimSheet = () => glove.best(catchable(), (q) => ({ pos: q.thing.obj.position, r: q.id ? 1 : 0.6 }), 14)
  const frameAt = (f: Frame) => new THREE.Vector3(railX(f.at), FRAME_Y, -6.7)
  const aimFrame = () => glove.best(frames.filter((f) => !f.done), (f) => ({ pos: frameAt(f), r: 1.4 }), 20)
  function act() {
    if (!mission.running || glove.busy) return
    const held = glove.held && sheetOf(glove.held)
    if (held) {
      const f = aimFrame()
      held.state = 'shot'
      const at = f ? frameAt(f) : null
      // Lead a moving frame by the time the throw takes.
      if (at) at.x += speed * at.distanceTo(g.camera.position) / 24
      const x = glove.fling(24, at, 0.1)
      if (x) x.spin.set(0, 0, 14)
      return
    }
    const q = aimSheet()
    if (!q) return
    q.state = 'hand'
    glove.handHint = q.id ? c.hint : c.draftHint
    glove.pull(q.thing); g.fx.hold = 0.03; mission.hit()
  }
  const prompt: Target = { label: () => '', use: act }
  glove.onFly = (x) => {
    if (x.p.z > -6.45) return
    const q = sheetOf(x.thing)
    const f = frames.find((k) => Math.abs(x.p.x - railX(k.at)) < 1.4 && Math.abs(x.p.y - FRAME_Y) < 1.5)
    if (!q || !f || f.done || x.hit.has(f)) return
    x.hit.add(f)
    if (!q.id) { g.ui.toast(c.draft, c.notFinal); return 'bounce' }
    if (q.id !== f.who) { mission.bad(c.posters[q.id].title, c.wrong, c.nudge); return 'bounce' }
    f.done = true; f.pop = 1; hung++; q.state = 'up'
    const o = x.thing.obj
    glove.shots.splice(glove.shots.indexOf(x), 1)
    f.grp.add(o); o.position.set(0, 0, 0.03); o.rotation.set(0, 0, 0); o.scale.setScalar(1.55)
    sparks.burst(frameAt(f), 70, 6); g.sfx.smash(hung); g.fx.hold = 0.07; g.player.shake = 0.2
    mission.good(c.posters[q.id].title, c.ok)
    for (const z of sheets) if (z.id) z.out = true
    if (hung === 2) { g.ui.toast(c.gust, c.gustBody); nextGust = 0 }
    if (hung === 4) mission.finish()
    return 'bounce'
  }

  const tmp = new THREE.Vector3()
  return {
    id: 'roof', title: t.floors.roof, music: 'roof', bounds: { x0: -6.8, x1: 6.8, z0: -4.9, z1: 6.6 }, spawn: [0, 5, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    reach() {
      if (!mission.running || glove.busy) return null
      if (glove.held) { const f = aimFrame(); if (!f) return null; prompt.label = () => `[${g.verb}] ${c.toss}: ${c.posters[f.who].who}`; prompt.peek = undefined; return prompt }
      const q = aimSheet()
      if (!q) return null
      const id = q.id
      prompt.label = () => `[${g.verb}] ${c.grab}`; prompt.peek = () => id ? c.posters[id].title : c.draft
      return prompt
    },
    useAir: () => { if (glove.held) act() },
    get answers() {
      const held = glove.held && !glove.busy ? sheetOf(glove.held) : null
      return { field: JSON.stringify({ held: held ? held.id ?? 'draft' : null, sheets: catchable().filter((q) => q.id).map((q) => q.thing.obj.position), frames: frames.filter((f) => !f.done).map((f) => ({ who: f.who, ...frameAt(f) })) }) }
    },
    objective() {
      if (!mission.running) return t.doneObj
      return !glove.held ? c.objPick : glove.held.kind === 'draft' ? c.objDraft : c.objHang
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        mission.hud([], frames.map((_, i) => i < hung ? true : undefined))
        nextGust -= dt
        if (nextGust <= 0) { gust = 1; nextGust = 5 + Math.random() * 3; g.sfx.wind() }
        speed += ((hung < 2 ? 0 : hung < 3 ? 0.9 : 1.5) * g.pace - speed) * Math.min(1, dt)
        shift += speed * dt
      }
      gust = Math.max(0, gust - dt * 0.45)
      const soft = g.reduceMotion ? 0.5 : 1
      wind += dt * (0.75 + hung * 0.16 + gust * 1.3) * soft
      // The gust leans on the player too.
      if (mission.running && active) g.player.vel.x += Math.sin(time * 0.6) * gust * dt * 9
      for (const q of sheets) {
        const o = q.thing.obj
        if (q.state === 'shot') { const x = glove.shots.find((k) => k.thing === q.thing); if (x && (x.still || x.t > 2.2)) { glove.shots.splice(glove.shots.indexOf(x), 1); q.state = 'fly'; q.rejoin = 0 } }
        if (q.state !== 'fly') continue
        // Printed posters after the first wait up under the glass.
        path(q, tmp); if (q.id && !q.out) tmp.y = 4.1
        q.rejoin = Math.min(1, q.rejoin + dt * 0.8)
        o.position.lerp(tmp, q.rejoin >= 1 ? 1 : 1 - Math.exp(-dt * (1 + q.rejoin * 8)))
        o.scale.setScalar(1)
        const face = Math.atan2(g.camera.position.x - o.position.x, g.camera.position.z - o.position.z)
        o.rotation.set(Math.sin(wind * 2 + q.seed) * 0.35, face + Math.sin(wind * 1.3 + q.seed) * (q.id ? 0.5 : 1.4), Math.sin(wind * 1.6 + q.seed * 2) * 0.4)
      }
      for (let i = 0; i < 46; i++) {
        const w = wind * (0.5 + (i % 5) * 0.09) + i * 1.9
        mtx.position.set(Math.sin(w) * (2.5 + (i % 7) * 0.6), 0.5 + ((i * 0.37 + wind * 0.2) % 3.9), Math.cos(w * 1.1) * (2 + (i % 5) * 0.8)); mtx.rotation.set(w * 2, w * 1.3, w); mtx.updateMatrix(); scraps.setMatrixAt(i, mtx.matrix)
      }
      scraps.instanceMatrix.needsUpdate = true
      for (const f of frames) {
        const x = railX(f.at)
        f.grp.position.x = x; f.pop = Math.max(0, f.pop - dt * 2.5); f.grp.scale.setScalar(1 + f.pop * 0.12)
        for (const k of f.crowd) {
          const want = x + (f.done ? k.off : k.off + Math.sin(time * 0.5 + k.seed) * 1.3), v = want - k.p.position.x
          k.p.position.x += Math.abs(v) > 4 ? v : v * Math.min(1, dt * 3)
          k.p.visible = Math.abs(k.p.position.x) < 6.6
          const yaw = f.done ? Math.PI : Math.cos(time * 0.5 + k.seed) > 0 ? Math.PI / 2 : -Math.PI / 2
          k.p.rotation.y += Math.atan2(Math.sin(yaw - k.p.rotation.y), Math.cos(yaw - k.p.rotation.y)) * Math.min(1, dt * 6)
          k.p.position.y = f.done ? Math.max(0, Math.sin(f.pop * Math.PI) * 0.3) : Math.abs(Math.sin(time * 5 + k.seed)) * 0.04
        }
      }
      glove.update(dt); sparks.update(dt); dust(dt, time)
    },
  }
}
