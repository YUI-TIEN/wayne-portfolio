import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, Sparks, lambert, paintPanel, type AABB } from '../engine/kit'
import { Glove, type Thing } from '../engine/glove'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import { type Lang } from '../i18n'
import type { Target } from '../engine/kit'
import { Mission, type MissionCopy } from './mission'
import { exitLift, fieldNotes, shuffle } from './common'

// L5 · The Field — Forward Deployed Engineer, as a night in a dark plant.
// The person who ran it for 31 years leaves in the morning. What she knows sits
// in objects all over the building. Go in, carry some out, go in again. Two
// things walk the halls: one hunts by sound, one only moves while nobody checks
// it. At dawn the three people who stay ask their questions.
// The plant, the people and the case are invented; the method is the real one.

/** 3 m tiles. # wall, . floor, T turbine, S shelf, R rack, G shutter, E way in. */
const PLAN = [
  '#################',
  '#.....#...#.....#',
  '#.S.S.......R.R.#',
  '#.....#...#.R.R.#',
  '#.S...#...#.....#',
  '###G####G####G###',
  '#...............#',
  '##.###.###.###.##',
  '#...#.......#...#',
  '#...#..TTT..#...#',
  '#......TTT......#',
  '#...#.......#...#',
  '##.###.###.###.##',
  '#...............#',
  '########E########',
]
const W = 17, D = PLAN.length, U = 3
const cx = (c: number) => (c - 8) * U, cz = (r: number) => (r - 14) * U - 1.5
const colOf = (x: number) => Math.round(x / U) + 8, rowOf = (z: number) => Math.floor(z / U) + 15
const QUOTA = 5, CAP = 4, NIGHT = 600

type RoomId = 'shop' | 'hall' | 'control' | 'store' | 'office' | 'servers'
type ItemId = 'kettle' | 'gauge' | 'wheel' | 'log' | 'boots' | 'radio' | 'belt' | 'card'
const WEIGHT: Record<ItemId, number> = { kettle: 1, gauge: 1, wheel: 2, log: 1, boots: 1, radio: 1, belt: 2, card: 1 }
const ROOM: Record<ItemId, RoomId> = { kettle: 'shop', gauge: 'control', wheel: 'hall', log: 'office', boots: 'store', radio: 'store', belt: 'servers', card: 'servers' }
/** Tiles of each room: columns then rows, before mirroring. */
const AREA: Record<RoomId, [number, number, number, number]> = { shop: [1, 3, 8, 11], hall: [5, 11, 8, 11], control: [13, 15, 8, 11], store: [1, 5, 1, 4], office: [7, 9, 1, 4], servers: [11, 15, 1, 4] }
const SPOTS: Record<RoomId, [number, number, number][]> = {
  shop: [[-21.7, 0.98, -15.6], [-21.7, 0.98, -18.4], [-14.6, 0.98, -9.8]],
  hall: [[-9.5, 0.95, -19.9], [9.5, 0.95, -10.1], [5.4, 0.95, -15.8]],
  control: [[21.5, 0.98, -11.2], [21.5, 0.98, -18.6], [14.5, 0.98, -9.9]],
  store: [[-21.7, 0.95, -41.2], [-8.4, 0.95, -41.2], [-8.4, 0.95, -31], [-21.7, 0.95, -35.6]],
  office: [[0.8, 1.0, -40.4], [-0.9, 1.0, -40.4]],
  servers: [[21.7, 0.95, -41.2], [8.4, 0.95, -41.2], [21.7, 0.95, -31], [8.4, 0.95, -31]],
}

interface Copy {
  mission: MissionCopy
  items: Record<ItemId, { name: string; tag: string; ask: string }>
  rooms: Record<RoomId, [string, string]>
  people: string[]
  plant: string; plantSub: string; take: string; heavy: string; full: string; fullBody: string; weight: string; noted: string
  fuse: string; fuseTag: string; breaker: string; noFuse: string; putFuse: string; power: string; powerBody: string; shutter: string; noPower: string
  table: string; tableEmpty: string; put: string; placed: string; enough: string; enoughBody: string
  bell: string; bellPeek: string; bellEarly: string
  can: string; canText: string; canHint: string; throwCan: string; sack: string; sackPeek: string
  caughtEar: string; caughtEarBody: string; caughtGuess: string; caughtGuessBody: string; lost: string; hintEar: string; hintGuess: string
  earRadio: string[]; guessRadio: string[]; gone: string; goneBody: string; sure: string
  six: string; sixBody: string
  map: string; mapBody: string; you: string; rulesHead: string; rules: string
  pack: string; noise: string; talk: string; asks: string; give: string; wrong: string; wrongBody: string; thanks: string; dawn: string[]
  statItems: string; caughtStat: string
  objIn: string; objShallow: string; objFuse: string; objBreaker: string; objDeep: string; objBack: string; objBell: string; objPeople: string; objEnd: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Work', 'Forward Deployed Engineer at MorphusAI'],
        ['When', '2026 to present'],
        ['My role', 'Work with frontline users to define needs, workflows and production acceptance, then make the deployment work'],
        ['The rule', 'This plant already runs. Add to it. Do not replace it.'],
        ['The place', 'Invented for this floor, people included. The steps are the ones I really use.'],
      ],
      start: ['June has run this plant for thirty-one years. She leaves at six in the morning.', 'What she knows is not in any manual. It is in things she left around the building. Bring me five of them.'],
      end: 'It is still running, and neither of us is in the room. Good work.',
      real: 'In the job',
      map: [
        ['Walked the building at night to find what one person knew.', 'Frontline discovery: define needs, workflows and production acceptance with the people who will use it.'],
        ['Put it on their table, next to what they already had.', 'Deploying the SHIKI Expert Core and the argsmem governed-memory layer into the agent runtimes teams already run.'],
        ['Kept checking the thing that was so sure of itself.', 'Separate model limits from deployment mistakes. Triage to a named root cause before rebuilding anything.'],
        ['Gave each person the piece that answers their question, and left.', 'Evidence-based verification on the real user flow, and a transferable operating path: handoff is part of the deliverable.'],
      ],
      file: 'From "the demo works" to production',
      body: 'I adapt SHIKI, memory, models, APIs, tools and content on top of the existing platform, walk the real user flow, resolve deployment issues, and leave behind an operating path someone else can run.',
      href: '/en/how-i-work/',
      more: [],
    },
    items: {
      kettle: { name: 'Dented kettle', tag: 'When it sings on its own, the east pipe is too hot. Nobody believes me. It has never been wrong.', ask: 'Is there any way to tell the east pipe is too hot before the sensor does?' },
      gauge: { name: 'Pressure gauge', tag: 'Reads two too high since the flood. Subtract two. I always have.', ask: 'The pressure reads ten and the limit is nine. Do I shut everything down?' },
      wheel: { name: 'Valve wheel', tag: 'Left-hand thread. Everybody turns it the wrong way first, and then harder.', ask: 'Valve four will not open. Should I get a longer bar?' },
      log: { name: 'Shift log', tag: 'Day shift writes what they changed on the last page, not on the first. Do not ask me why.', ask: 'I just clocked in. Where do I see what the day shift changed?' },
      boots: { name: 'Rubber boots', tag: 'Water in the store is normal in May. In any other month, call me. Or whoever is me by then.', ask: 'There is water in the store and it is May. Do I wake somebody up?' },
      radio: { name: 'Small radio', tag: 'Leave it on for the new ones. A quiet plant at night makes people press buttons.', ask: 'The new one keeps pressing buttons at three in the morning. What did June do about that?' },
      belt: { name: 'Fan belt', tag: 'Rack three chirps like a bird before the belt goes. From then on you have one hour.', ask: 'One of the racks is chirping. What does it need, and how long have I got?' },
      card: { name: 'Restart card', tag: 'If it stops on a Sunday: drain it, wait until the knocking ends, then start. Not before the knocking ends.', ask: 'It is Sunday, it has stopped, and you are gone. What do I do?' },
    },
    rooms: { shop: ['Workshop', 'Fuses are kept here.'], hall: ['Turbine hall', 'The heart of the place.'], control: ['Control room', 'The breaker is in here.'], store: ['Flooded store', 'Every step splashes.'], office: ["June's office", 'Somebody left the lamp on.'], servers: ['Server room', 'Warm, and too many corners.'] },
    people: ['Night shift', 'Planner', 'Site lead'],
    plant: 'PLANT 7', plantSub: 'in operation since 1984', take: 'Take', heavy: 'heavy', full: 'Your arms are full', fullBody: 'Take what you have back to the hut first.', weight: 'weight', noted: 'Tag',
    fuse: 'Fuse', fuseTag: 'Main fuse, 400 A. Goes into the breaker in the control room.', breaker: 'Breaker', noFuse: 'The fuse is missing. There should be one in the workshop', putFuse: 'Put the fuse in', power: 'Power is back', powerBody: 'The three shutters in the north are opening. Everything in here heard that.', shutter: 'Shutter', noPower: 'No power. Workshop: fuse. Control room: breaker',
    table: "June's table", tableEmpty: 'Bring things from the building here', put: 'Put down what you carry', placed: 'On the table', enough: 'That is enough', enoughBody: 'Ring the bell to end the night, or go in again for the rest.',
    bell: 'Ring the bell', bellPeek: 'Ends the night', bellEarly: 'Five things first',
    can: 'Empty can', canText: 'An empty can. Very loud when it lands.', canHint: 'Throw it: the noise will be over there, not here', throwCan: 'Pull', sack: 'Pick up what you dropped', sackPeek: 'Everything is still in it',
    caughtEar: 'It heard you', caughtEarBody: 'You woke up at the hut. What you carried is still in there.', caughtGuess: 'It was sure, and you did not check', caughtGuessBody: 'You woke up at the hut. What you carried is still in there.', lost: 'Dropped', hintEar: 'It is blind. Crouching (Ctrl) is silent, and so is standing still against a wall. Cans are louder than you.', hintGuess: 'It only moves while you look away. Keep your light on it until the number reaches zero.',
    earRadio: ['That is an old machine, and it is blind. It goes to whatever it hears.', 'Press Ctrl to crouch and you make no sound. Throw a can where you want it to go.'], guessRadio: ['See the face with the percentage? It is never in doubt, and it only moves while nobody checks.', 'So check. Keep looking at it until it is not so sure anymore.'], gone: 'Checked', goneBody: 'It fell apart into paper. It will be back.', sure: 'SURE',
    six: 'Six in the morning', sixBody: 'June is staying a little longer. Please hurry.',
    map: 'Floor plan', mapBody: 'Drawn as you go. The lines are walls, the cross is you.', you: 'You', rulesHead: 'NIGHT RULES', rules: '1. It is blind. It goes where the noise is.\n2. The one with the number only moves when you look away.\n3. Carry less, run more.\n4. Nothing comes out here.',
    pack: 'Arms', noise: 'Noise', talk: 'Talk to', asks: 'asks', give: 'Which of June\'s things answers that?', wrong: 'That does not help them', wrongBody: 'Listen to the question again. One of the tags answers it word for word.', thanks: 'That is it. Now I know it too.', dawn: ['Morning. June has gone home.', 'Three people stay. Each has one question. The answers are on the table.'],
    statItems: 'things found', caughtStat: 'times caught',
    objIn: 'Go into the building. June\'s things carry a bright tag', objShallow: 'Find June\'s things in the front rooms (M: floor plan)', objFuse: 'The shutters need power. Look for a fuse in the workshop', objBreaker: 'Put the fuse into the breaker in the control room', objDeep: 'The shutters in the north are open. Find more of June\'s things', objBack: 'Take what you carry to the table at the hut', objBell: 'Ring the bell at the hut, or go in again for the rest', objPeople: 'Talk to the three people at the hut', objEnd: 'Watch the building',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['工作', 'MorphusAI Forward Deployed Engineer'],
        ['時間', '2026 年到現在'],
        ['我的角色', '跟第一線使用者一起定義需求、流程和上線驗收，再把部署做到真的能用'],
        ['規則', '這座廠本來就在運轉。往上加，不要換掉。'],
        ['這個現場', '為了這一層虛構的，人也是。步驟是我真的在用的。'],
      ],
      start: ['阿春顧這座廠三十一年了，早上六點她就退休。', '她懂的事不在任何手冊裡，在她留在廠裡的東西上。帶五樣回來給我。'],
      end: '它還在跑，而我們兩個都不在現場。做得好。',
      real: '在工作裡',
      map: [
        ['半夜走進廠裡，把一個人懂的事找出來。', '前線需求探索：跟真正會用的人一起定義需求、流程和上線驗收。'],
        ['放上他們的桌子，跟原本就有的東西擺在一起。', '把 SHIKI Expert Core 與 argsmem 受治理記憶層，部署進團隊本來就在用的 agent runtime。'],
        ['那個什麼都很肯定的東西，一直盯著它查證。', '先分清楚是模型極限還是部署錯誤。先診斷到有名字的根因，再決定要不要重做。'],
        ['把能回答問題的那一樣交給每個人，然後離開。', '在真實使用流程上做證據驗證，並留下別人能接手的運作方式：交接是交付的一部分。'],
      ],
      file: '從「demo 能跑」到 production',
      body: '我在既有平台上調整 SHIKI、記憶、模型、API、工具和內容，走過真實使用流程，解決部署問題，留下別人也能接手運作的方式。',
      href: '/zh-tw/how-i-work/',
      more: [],
    },
    items: {
      kettle: { name: '凹掉的水壺', tag: '它自己叫起來的時候，就是東邊的管子太燙了。沒人信我，但它沒有錯過。', ask: '有沒有辦法在感測器之前，就知道東邊的管子太燙？' },
      gauge: { name: '壓力表', tag: '淹水那次之後就多兩格。減二，我一直都是這樣看的。', ask: '壓力顯示十，上限是九。我要全部停機嗎？' },
      wheel: { name: '閥門轉盤', tag: '反牙。每個人都先轉錯邊，然後再更用力轉錯邊。', ask: '四號閥打不開，我該去拿更長的桿子嗎？' },
      log: { name: '交班簿', tag: '日班改了什麼，都寫在最後一頁，不是第一頁。不要問我為什麼。', ask: '我剛上班，要去哪裡看日班改了什麼？' },
      boots: { name: '雨鞋', tag: '倉庫五月積水是正常的。其他月份，打給我。或打給到時候的那個我。', ask: '倉庫有水，現在是五月。我要把人叫起來嗎？' },
      radio: { name: '小收音機', tag: '留給新人，要一直開著。半夜廠裡太安靜，人就會開始亂按按鈕。', ask: '新人凌晨三點老是在亂按按鈕。以前阿春都怎麼辦？' },
      belt: { name: '風扇皮帶', tag: '三號機櫃的皮帶要斷之前，會像鳥一樣叫。從那時候起，你有一個小時。', ask: '有一台機櫃在啾啾叫。它需要什麼？我還有多少時間？' },
      card: { name: '重啟卡', tag: '如果它禮拜天停了：先排水，等敲擊聲停，再啟動。敲擊聲沒停之前不要動。', ask: '今天禮拜天，它停了，你們都不在。我該怎麼做？' },
    },
    rooms: { shop: ['工具間', '保險絲放在這裡。'], hall: ['渦輪大廳', '整座廠的心臟。'], control: ['控制室', '配電箱在這裡。'], store: ['淹水倉庫', '每走一步都有水聲。'], office: ['阿春的辦公室', '有人忘了關檯燈。'], servers: ['機房', '很暖，轉角太多。'] },
    people: ['夜班人員', '排程人員', '現場主管'],
    plant: '七號廠', plantSub: 'in operation since 1984', take: '拿取', heavy: '重', full: '手上拿滿了', fullBody: '先把手上的東西送回小屋。', weight: '重量', noted: '標籤',
    fuse: '保險絲', fuseTag: '主保險絲，400 A。裝進控制室的配電箱。', breaker: '配電箱', noFuse: '少了保險絲，工具間應該有一支', putFuse: '裝上保險絲', power: '電來了', powerBody: '北側三道鐵捲門正在打開。廠裡所有東西都聽見了。', shutter: '鐵捲門', noPower: '沒有電。工具間有保險絲，控制室有配電箱',
    table: '阿春的桌子', tableEmpty: '把廠裡找到的東西帶來這裡', put: '放下手上的東西', placed: '放上桌了', enough: '這樣就夠了', enoughBody: '敲鐘結束這一晚，或者再進去把剩下的找齊。',
    bell: '敲鐘', bellPeek: '結束這一晚', bellEarly: '要先有五樣東西',
    can: '空罐子', canText: '一個空罐子，落地的時候非常大聲。', canHint: '丟出去：聲音就會在那邊，不在你這邊', throwCan: '吸過來', sack: '撿回掉落的東西', sackPeek: '全都還在裡面',
    caughtEar: '它聽到你了', caughtEarBody: '你在小屋醒來，手上的東西掉在裡面。', caughtGuess: '它很肯定，而你沒有查證', caughtGuessBody: '你在小屋醒來，手上的東西掉在裡面。', lost: '掉落', hintEar: '它看不見。按 Ctrl 蹲著走沒有聲音，貼著牆不動也沒有。罐子比你大聲。', hintGuess: '你不看它，它才會動。用手電筒一直照著它，直到數字歸零。',
    earRadio: ['那是一台老機器，它看不見，哪裡有聲音就往哪裡去。', '按 Ctrl 蹲下就不會出聲。想讓它去哪裡，就往那裡丟罐子。'], guessRadio: ['看到那張寫著百分比的臉嗎？它什麼都很肯定，而且只在沒人查證的時候移動。', '所以就查證。一直看著它，看到它沒那麼肯定為止。'], gone: '查證完畢', goneBody: '它散成一地的紙，等一下還會回來。', sure: '肯定',
    six: '早上六點', sixBody: '阿春願意再多留一會兒，請快一點。',
    map: '平面圖', mapBody: '走到哪裡畫到哪裡。線是牆，叉叉是你。', you: '你', rulesHead: '夜班守則', rules: '1. 牠看不見，哪裡有聲音就去哪裡。\n2. 臉上有數字的那個，你不看它，它才會動。\n3. 拿少一點，跑得快一點。\n4. 它們不會出來外面。',
    pack: '手上', noise: '聲響', talk: '找他聊：', asks: '想問', give: '阿春的哪一樣東西能回答這個問題？', wrong: '這個幫不上他', wrongBody: '再看一次問題。有一張標籤剛好就在回答它。', thanks: '就是這個。現在我也知道了。', dawn: ['天亮了，阿春回家了。', '留下來的有三個人，每個人有一個問題。答案都在桌上。'],
    statItems: '找到的東西', caughtStat: '被抓次數',
    objIn: '走進廠房。阿春的東西都掛著發亮的標籤', objShallow: '在前面幾個房間找阿春的東西（M：平面圖）', objFuse: '鐵捲門需要電。去工具間找保險絲', objBreaker: '把保險絲裝進控制室的配電箱', objDeep: '北側的鐵捲門開了，去找更多阿春的東西', objBack: '把手上的東西帶回小屋，放上桌', objBell: '到小屋敲鐘，或再進去把剩下的找齊', objPeople: '去跟小屋旁的三個人說話', objEnd: '看看那座廠',
  },
}

export function createField(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat, scene = kit.scene
  // --- Layout: mirrored half of the time, with two doorways blocked at random ---
  const mir = Math.random() < 0.5, sx = mir ? -1 : 1
  const grid = PLAN.map((r) => (mir ? [...r].reverse() : [...r]))
  const blocks = [[7, shuffle([2, 6, 10, 14])[0]], [12, shuffle([2, 6, 10, 14])[0]]] as const
  for (const [r, col] of blocks) grid[r][col] = 'X'
  let power = false
  const solid = (col: number, r: number) => { const q = grid[r]?.[col]; return q === undefined ? r < D : q === 'G' ? !power : '#TSRX'.includes(q) }
  const solidAt = (x: number, z: number) => z < 0 && solid(colOf(x), rowOf(z))
  const sight = (ax: number, az: number, bx: number, bz: number) => {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.35)
    for (let i = 1; i < n; i++) if (solidAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false
    return true
  }
  /** Steps from every tile to the target, walls respected. */
  const flow = (col: number, r: number) => {
    const d = new Int16Array(W * D).fill(-1)
    if (solid(col, r) || !grid[r]) return d
    const q = [r * W + col]; d[q[0]] = 0
    for (let i = 0; i < q.length; i++) {
      const a = q[i], x = a % W, y = (a - x) / W
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (ny >= 0 && ny < D && nx >= 0 && nx < W && d[k] < 0 && !solid(nx, ny)) { d[k] = d[a] + 1; q.push(k) } }
    }
    return d
  }

  scene.fog = new THREE.Fog(0x000000, 14, 56)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x1c1c1c, 0.2); scene.add(hemi)
  const sky = new THREE.DirectionalLight(0xffffff, 0.16); sky.position.set(10, 20, 16); scene.add(sky)

  // --- Ground, walls, roof ---
  const tile = (draw: (q: CanvasRenderingContext2D) => void, rx: number, rz: number) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256
    const q = cv.getContext('2d'); if (q) draw(q)
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rx, rz); tx.anisotropy = 4
    return tx
  }
  const concrete = tile((q) => {
    q.fillStyle = '#8c8c8c'; q.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) { const v = 100 + Math.random() * 60; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 18, 2 + Math.random() * 5) }
    q.fillStyle = '#4c4c4c'; q.fillRect(0, 0, 256, 4); q.fillRect(0, 0, 4, 256); q.fillRect(128, 0, 2, 256)
  }, 17, 15)
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(W * U, D * U), lambert(0xffffff, { map: concrete })); inside.rotation.x = -Math.PI / 2; inside.position.set(0, 0, -D * U / 2); scene.add(inside)
  const gravel = tile((q) => { q.fillStyle = '#3c3c3c'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { const v = 30 + Math.random() * 80; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(Math.random() * 256, Math.random() * 256, 3, 2) } }, 18, 10)
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(90, 46), lambert(0xffffff, { map: gravel })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.01, 23); scene.add(yard)
  const bricks = tile((q) => {
    q.fillStyle = '#9a9a9a'; q.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) { const v = 120 + Math.random() * 50; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(Math.random() * 256, Math.random() * 256, 3, 12 + Math.random() * 60) }
    q.fillStyle = '#444'; q.fillRect(0, 0, 256, 5); q.fillRect(0, 0, 5, 256); q.fillRect(0, 168, 256, 8); q.fillStyle = '#3a3a3a'; q.fillRect(0, 176, 256, 80); q.fillStyle = '#666'; for (const x of [40, 210]) for (const y of [30, 140]) q.fillRect(x, y, 8, 8)
  }, 1, 1)
  const H = 3.5, wallM = lambert(0xffffff, { map: bricks }), cells: [number, number][] = []
  grid.forEach((row, r) => row.forEach((q, col) => { if (q === '#') cells.push([col, r]) }))
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(U, H, U), wallM, cells.length), o3 = new THREE.Object3D()
  cells.forEach(([col, r], i) => { o3.position.set(cx(col), H / 2, cz(r)); o3.updateMatrix(); walls.setMatrixAt(i, o3.matrix) })
  walls.castShadow = walls.receiveShadow = true; walls.frustumCulled = false; scene.add(walls)
  // Colliders: one per run of wall tiles instead of one per tile.
  grid.forEach((row, r) => { for (let a = 0; a < W; a++) if (row[a] === '#') { let e = a; while (row[e + 1] === '#') e++; kit.colliders.push({ x0: cx(a) - 1.5, x1: cx(e) + 1.5, z0: cz(r) - 1.5, z1: cz(r) + 1.5 }); a = e } })
  const ceil = lambert(0x5a5a5a), HZ = -15, HH = 9
  const top = (w: number, d: number, x: number, y: number, z: number) => kit.box(w, 0.2, d, x, y, z, ceil)
  top(51, 24, 0, H + 0.1, -33); top(51, 9, 0, H + 0.1, -4.5); top(15, 12, -18, H + 0.1, HZ); top(15, 12, 18, H + 0.1, HZ)
  for (const s of [-1, 1]) { kit.box(0.4, HH - H, 12.4, s * 10.7, (HH + H) / 2, HZ, m.wall); kit.box(21.4, HH - H, 0.4, 0, (HH + H) / 2, HZ + s * 6.2, m.wall) }
  for (let i = 0; i < 4; i++) top(21, 2.2, 0, HH + 0.1, HZ - 4.9 + i * 3.3)
  for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) kit.box(0.1, 0.1, 1.2, -8 + k * 4, HH, HZ - 3.25 + i * 3.3, m.dark)
  // Pipes and cable trays along the corridors give the beam something to slide over.
  for (const z of [-25.9, -4.0]) for (const [dy, r] of [[0.35, 0.16], [0.72, 0.09], [0.95, 0.06]] as const) { const p = kit.cyl(r, r, 45, 0, H - dy, z - dy * 0.6, m.mid, 8); p.rotation.z = Math.PI / 2 }
  for (const z of [-25.5, -4.5]) for (let x = -21; x <= 21; x += 6) { kit.box(0.08, H, 0.2, x + 1.4, H / 2, z - 1.42, m.dark); kit.box(1.1, 0.06, 0.2, x, H - 0.05, z, m.metal) }

  // Glowing strips on the floor: the only thing that still says where to go.
  const strips: [number, number, number][] = []
  for (let x = -21; x <= 21; x += 1.5) for (const z of [-25.5, -4.5]) strips.push([x, z, 0])
  for (const [col, a, e] of [[2, 12, 7], [6, 12, 7], [10, 12, 7], [14, 12, 7], [3, 5, 2], [8, 5, 2], [13, 5, 2], [8, 14, 13]]) for (let r = a; r >= e; r -= 0.5) if (Number.isInteger(r) ? grid[r][mir ? 16 - col : col] !== 'X' : true) strips.push([cx(col) * sx, cz(r), 1])
  const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.012, 0.07), new THREE.MeshBasicMaterial({ color: 0x8a8a8a }), strips.length)
  strips.forEach(([x, z, v], i) => { o3.position.set(x, 0.01, z); o3.rotation.y = v ? Math.PI / 2 : 0; o3.updateMatrix(); glow.setMatrixAt(i, o3.matrix) }); o3.rotation.y = 0; glow.frustumCulled = false; scene.add(glow)

  // --- Outside: the front, two stacks, the beacon, and what stands in the rain ---
  kit.box(52, 4.5, 0.5, 0, 5.6, -0.4, m.wall); kit.box(53, 0.4, 1.2, 0, 8, -0.4, m.mid)
  for (const s of [-1, 1]) { kit.box(0.5, 3.4, 0.5, s * 1.7, 1.7, 0.1, m.metal); for (let i = 0; i < 5; i++) kit.box(0.5, 8, 0.7, s * (6 + i * 4.4), 4, 0.05, m.dark) }
  kit.box(4, 0.2, 2, 0, 3.6, 0.9, m.metal)
  const windows = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => { const w = kit.box(2.8, 1.5, 0.1, s * (8.2 + i * 4.4), 5.6, -0.1, m.off); for (const d of [-0.7, 0, 0.7]) kit.box(0.08, 1.5, 0.06, s * (8.2 + i * 4.4) + d, 5.6, -0.02, m.dark); return w }))
  const plate = kit.sign(c.plant, c.plantSub, 5.4); plate.position.set(0, 5.6, 0.0)
  for (const [x, z, r, hh] of [[-15, -14, 1.5, 24], [-10, -18, 1.1, 19]] as const) { kit.cyl(r * 0.8, r, hh, x * sx, hh / 2, z, lambert(0x555555), 14); for (let i = 0; i < 3; i++) kit.cyl(r * 0.9, r * 0.9, 0.3, x * sx, hh - 1 - i * 3, z, m.metal, 14) }
  const mast = new THREE.Group(); mast.position.set(14 * sx, 8, -6); scene.add(mast)
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [0, 0.8]]) { const l = kit.cyl(0.06, 0.08, 15, x * 0.5, 7, z * 0.5, m.metal, 5, mast); l.rotation.set(-z * 0.05, 0, x * 0.05) }
  for (let i = 0; i < 7; i++) kit.box(0.9 - i * 0.08, 0.06, 0.9 - i * 0.08, 0, 1 + i * 2, 0, m.metal, false, mast)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); beacon.position.y = 14.8; mast.add(beacon)
  const fence = (x0: number, z0: number, x1: number, z1: number) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.5); for (let i = 0; i <= n; i++) kit.box(0.08, 2.6, 0.08, x0 + (x1 - x0) * i / n, 1.3, z0 + (z1 - z0) * i / n, m.metal); for (const y of [0.4, 1.4, 2.5]) { const r = kit.box(0.04, 0.04, Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, m.mid); r.rotation.y = Math.atan2(x1 - x0, z1 - z0) } }
  fence(-15, 0.5, -15, 22); fence(15, 0.5, 15, 22); fence(-15, 22, 15, 22)
  for (const s of [-1, 1]) { kit.box(2.4, 2.2, 5, s * 11.5, 1.1, 7, m.dark, true); for (let i = 0; i < 6; i++) kit.box(0.08, 2, 0.1, s * 11.5 - s * 1.24, 1.1, 5 + i * 0.8, m.mid) }
  for (const [x, z, s] of [[-6.5, 5, 1], [-7.2, 4.2, 0.7], [7, 3, 1]] as const) { kit.cyl(0.4 * s, 0.4 * s, 1.1 * s, x, 0.55 * s, z, m.mid, 12); kit.collide(x, z, 0.8, 0.8) }

  // --- The hut: light, table, rules, bell ---
  const hx = -3.6, hz = 15
  kit.box(7, 0.16, 4.6, hx, 2.9, hz, m.metal); for (const [x, z] of [[-3.3, -2.1], [3.3, -2.1], [-3.3, 2.1], [3.3, 2.1]]) { kit.box(0.14, 2.9, 0.14, hx + x, 1.45, hz + z, m.metal); kit.collide(hx + x, hz + z, 0.2, 0.2) }
  kit.box(7, 2.7, 0.12, hx, 1.35, hz + 2.2, m.wall, true); kit.box(0.12, 2.7, 4.5, hx - 3.4, 1.35, hz, m.wall, true)
  kit.box(3.4, 0.08, 1.1, hx - 0.6, 0.92, hz + 1.3, m.mid, true); for (const d of [-1.5, 1.5]) kit.box(0.08, 0.9, 0.9, hx - 0.6 + d, 0.45, hz + 1.3, m.dark)
  kit.spot({ x: hx, y: 2.75, z: hz }, { x: hx - 0.4, y: 0, z: hz + 0.5 }, 13, 1.15, true, 9)
  kit.cyl(0.14, 0.3, 0.2, hx, 2.7, hz, m.bright, 12)
  const rules = kit.card(1.9, 1.9, 480, (q, w, hh) => paintPanel(q, w, hh, c.rulesHead, c.rules, g.lang === 'en' ? 26 : 29, true)); rules.mesh.position.set(hx - 3.32, 1.75, hz - 0.2); rules.mesh.rotation.y = Math.PI / 2
  kit.cyl(0.05, 0.05, 2.2, hx + 2.4, 1.1, hz - 1.7, m.metal, 8); kit.box(0.7, 0.06, 0.06, hx + 2.1, 2.2, hz - 1.7, m.metal)
  const bell = kit.cyl(0.1, 0.26, 0.34, hx + 1.85, 1.95, hz - 1.7, m.bright, 14); kit.collide(hx + 2.4, hz - 1.7, 0.3, 0.3)
  exitLift(g, 7.5, 21.4, Math.PI)
  kit.spot({ x: 0, y: 5.6, z: 3.2 }, { x: 0, y: 0, z: 0.4 }, 12, 0.7, false, 11)

  // --- Rain, and weather you can hear ---
  const RN = 700, rain = new Float32Array(RN * 6), rainGeo = new THREE.BufferGeometry()
  for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 30, y = Math.random() * 9, z = (Math.random() - 0.5) * 30; rain.set([x, y, z, x + 0.05, y - 0.5, z], i * 6) }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rain, 3))
  const drops = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0.55 })); drops.frustumCulled = false; scene.add(drops)

  // --- Rooms. Coordinates are written for the unmirrored plan ---
  const B = (w: number, hh: number, d: number, x: number, y: number, z: number, mt: THREE.Material, hit = false) => kit.box(w, hh, d, x * sx, y, z, mt, hit)
  const C = (a: number, b: number, hh: number, x: number, y: number, z: number, mt: THREE.Material, seg = 12) => kit.cyl(a, b, hh, x * sx, y, z, mt, seg)
  const doorSign = (id: RoomId, col: number, r: number, south: boolean) => { const s = kit.sign(c.rooms[id][0], '', 2.2); s.position.set(cx(col) * sx, 2.95, cz(r) + (south ? 1.53 : -1.53)); if (!south) s.rotation.y = Math.PI }
  for (const [id, col] of [['shop', 2], ['hall', 6], ['hall', 10], ['control', 14]] as const) { doorSign(id, col, 12, true); doorSign(id, col, 7, false) }
  for (const [id, col] of [['store', 3], ['office', 8], ['servers', 13]] as const) doorSign(id, col, 5, true)
  for (const [r, col] of blocks) { for (let i = 0; i < 9; i++) { const b = kit.box(0.95, 0.95, 0.95, cx(col) - 1 + (i % 3), 0.48 + Math.floor(i / 3) * 0.97, cz(r) + (i % 2) * 0.3, i % 2 ? m.mid : m.wall); b.rotation.y = (i * 1.7) % 0.4 } kit.collide(cx(col), cz(r), 3, 1.6) }
  const crate = (x: number, z: number) => { B(1, 0.9, 1, x, 0.45, z, m.mid, true); B(1.06, 0.06, 1.06, x, 0.88, z, m.dark); B(0.08, 0.9, 1.04, x, 0.45, z, m.dark) }
  // Workshop: benches, lockers, chains that do not hang quite still.
  B(1.2, 0.08, 5, -21.8, 0.92, -16.8, m.metal); for (const z of [-19, -14.6]) B(1, 0.9, 0.1, -21.8, 0.45, z, m.dark); kit.collide(-21.8 * sx, -16.8, 1.2, 5)
  B(1.8, 0.9, 1, -14.6, 0.45, -9.8, m.mid, true)
  for (let i = 0; i < 4; i++) { B(0.9, 2.1, 0.6, -14, 1.05, -20.4 + i * 0.95, i % 2 ? m.mid : m.wall, true); B(0.04, 0.3, 0.06, -14.47, 1.2, -20.2 + i * 0.95, m.metal) }
  for (let i = 0; i < 7; i++) B(0.06, 0.5 + (i % 3) * 0.2, 0.08, -22.4, 1.9, -19 + i * 0.7, m.metal)
  const chains = [[-18.4, -17], [-17.2, -13.4], [-19.6, -12.2]].map(([x, z], i) => { const q = new THREE.Group(); q.position.set(x * sx, H, z); scene.add(q); for (let k = 0; k < 9; k++) kit.box(0.07, 0.15, 0.03, 0, -0.12 - k * 0.17, 0, m.metal, false, q).rotation.y = k % 2 ? 1.5 : 0; kit.box(0.22, 0.28, 0.06, 0, -1.8, 0, m.metal, false, q); return { q, s: i * 2 } })
  // Turbine hall.
  const turbine = new THREE.Group(); turbine.position.set(0, 2.5, HZ); scene.add(turbine)
  for (const [x, r, l] of [[-2.6, 2.1, 3], [0.3, 2.5, 2.8], [2.9, 1.7, 2.4]] as const) { const q = kit.cyl(r, r, l, x, 0, 0, lambert(0xb4b4b4), 26, turbine); q.rotation.z = Math.PI / 2 }
  for (let i = 0; i < 6; i++) kit.cyl(2.62 - Math.abs(i - 3) * 0.14, 2.62 - Math.abs(i - 3) * 0.14, 0.18, -3.8 + i * 1.55, 0, 0, m.dark, 26, turbine).rotation.z = Math.PI / 2
  const rotor = new THREE.Group(); rotor.position.x = -4.3; turbine.add(rotor); for (let i = 0; i < 14; i++) { const q = kit.box(0.1, 1.7, 0.34, 0, 0, 0, m.metal, false, rotor), a = i / 14 * Math.PI * 2; q.position.set(0, Math.cos(a) * 1, Math.sin(a) * 1); q.rotation.set(a, 0.6, 0) }
  kit.box(9, 0.5, 4, 0, 0.25, HZ, m.dark); kit.collide(0, HZ, 9, 6)
  for (const x of [-9.5, 9.5]) for (const z of [-19.9, -10.1]) if ((x < 0) === (z < -15)) crate(x, z)
  crate(5.4, -15.8)
  kit.railing(-10.4, HZ - 5.9, 10.4, HZ - 5.9, 5.2); kit.box(21, 0.1, 1.2, 0, 5.2, HZ - 5.4, m.metal)
  const moon = kit.spot({ x: 5, y: 16, z: HZ - 4 }, { x: -1, y: 0, z: HZ + 1 }, 30, 0.62, true, 26)
  for (let i = 0; i < 3; i++) kit.shaft(new THREE.Vector3(1.5, HH, HZ - 3.25 + i * 3.3), new THREE.Vector3(-0.35, -1, 0.25), 16, 0.9, 10, 0.05)
  // Control room: dead screens, one that is not, and the breaker.
  B(1.2, 0.9, 10, 21.8, 0.45, -15, m.mid, true); B(1.3, 0.06, 10.1, 21.8, 0.93, -15, m.metal); B(1.6, 0.9, 1, 14.5, 0.45, -9.9, m.mid, true)
  for (let i = 0; i < 5; i++) B(0.08, 1.1, 1.6, 22.4, 2.1, -18.8 + i * 1.9, m.off)
  const alive = kit.screen(1.5, 1.0, [300, 200], (q, time) => {
    q.fillStyle = '#000'; q.fillRect(0, 0, 300, 200); q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = 3; q.beginPath()
    for (let x = 0; x < 300; x += 6) q.lineTo(x, 110 + Math.sin(x * 0.05 + time * 4) * (power ? 46 : 8) + Math.random() * 6)
    q.stroke(); q.textAlign = 'left'; q.font = `700 24px ${CANVAS_TYPE}`; q.fillText(power ? 'RUNNING' : 'BATTERY 4%', 14, 32)
  }, 0.1); alive.mesh.position.set(22.34 * sx, 2.1, -15); alive.mesh.rotation.y = -sx * Math.PI / 2
  for (let i = 0; i < 2; i++) { const z = -17 + i * 4.4; C(0.28, 0.28, 0.08, 20.2, 0.5, z, m.dark); C(0.05, 0.05, 0.5, 20.2, 0.25, z, m.metal, 6); B(0.08, 0.6, 0.5, 19.9, 0.85, z, m.dark) }
  B(1.3, 1.7, 0.3, 15, 1.5, -20.85, m.metal); const lever = B(0.14, 0.7, 0.14, 15.35, 1.5, -20.6, m.bright); const socket = B(0.22, 0.5, 0.1, 14.7, 1.5, -20.66, m.off)
  // Flooded store.
  const water = new THREE.Mesh(new THREE.PlaneGeometry(15, 12, 24, 20), lambert(0xd0d0d0, { transparent: true, opacity: 0.55, flatShading: true })); water.rotation.x = -Math.PI / 2; water.position.set(-15 * sx, 0.2, -36); scene.add(water)
  for (const [col, r] of [[2, 2], [4, 2], [2, 4]]) { const x = cx(col), z = cz(r); for (let y = 0; y < 4; y++) B(2.6, 0.06, 1.1, x, 0.3 + y * 0.75, z, m.metal); for (const a of [-1.25, 1.25]) for (const d of [-0.5, 0.5]) B(0.07, 2.7, 0.07, x + a, 1.35, z + d, m.dark); for (let k = 0; k < 7; k++) B(0.45, 0.4, 0.5, x - 1 + (k % 4) * 0.62, 0.55 + Math.floor(k / 4) * 0.75 + (k > 5 ? 0.75 : 0), z, k % 2 ? m.mid : m.wall); kit.collide(x * sx, z, 2.7, 1.2) }
  for (const [x, z] of [[-21.7, -41.2], [-8.4, -41.2], [-8.4, -31], [-21.7, -35.6]]) crate(x, z)
  const swing = new THREE.Group(); swing.position.set(-13.5 * sx, H, -34.5); scene.add(swing); kit.cyl(0.015, 0.015, 1.1, 0, -0.55, 0, m.dark, 4, swing); kit.cyl(0.08, 0.26, 0.22, 0, -1.15, 0, m.metal, 10, swing)
  const swingL = new THREE.PointLight(0xffffff, 0, 9, 1.2); swingL.position.y = -1.35; swing.add(swingL)
  // June's office: the only warm light in the building.
  B(3, 0.08, 1.1, 0, 0.93, -40.6, m.mid); B(0.5, 0.9, 1, -1.2, 0.45, -40.6, m.dark); B(0.5, 0.9, 1, 1.2, 0.45, -40.6, m.dark); kit.collide(0, -40.6, 3, 1.1)
  C(0.12, 0.14, 0.05, 0, 0.99, -40.8, m.dark); C(0.02, 0.02, 0.5, 0, 1.22, -40.8, m.metal, 5); C(0.07, 0.2, 0.16, 0, 1.5, -40.7, m.bright)
  const deskL = new THREE.PointLight(0xffffff, 4.5, 8, 1.1); deskL.position.set(0, 1.9, -40); scene.add(deskL)
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) { B(0.7, 0.42, 0.5, -4.1, 0.25 + k * 0.46, -31.2 - i * 0.74, (i + k) % 3 ? m.mid : m.wall); B(0.05, 0.06, 0.16, -3.73, 0.25 + k * 0.46, -31.2 - i * 0.74, m.metal) } kit.collide(-4.1 * sx, -33.05, 0.8, 4.6)
  const years = kit.card(1.7, 1.2, 420, (q, w, hh) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, hh); q.fillStyle = '#000'; for (let i = 0; i < 31; i++) { const x = 30 + (i % 10) * 37, y = 30 + Math.floor(i / 10) * 66; q.fillRect(x, y, 5, 46); if (i % 5 === 4) { q.save(); q.translate(x, y + 23); q.rotate(1.25); q.fillRect(-4, 0, 5, 150); q.restore() } } }); years.mesh.position.set(0, 2.2, -41.93)
  const chair = new THREE.Group(); chair.position.set(0.3, 0, -39.2); scene.add(chair); kit.box(0.55, 0.06, 0.5, 0, 0.5, 0, m.mid, false, chair); kit.box(0.55, 0.8, 0.06, 0, 0.9, 0.26, m.mid, false, chair); for (const [x, z] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.22], [0.24, 0.22]]) kit.box(0.05, 0.5, 0.05, x, 0.25, z, m.dark, false, chair)
  // Server room: racks with lights that wake with the power.
  const LN = 480, leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }), LN), ledAt: THREE.Vector3[] = []
  for (const [col, r] of [[12, 2], [14, 2], [12, 3], [14, 3]]) { const x = cx(col), z = cz(r); B(1.2, 2.5, 2.96, x, 1.25, z, m.dark); for (let k = 0; k < 8; k++) B(1.24, 0.02, 2.7, x, 0.3 + k * 0.28, z, m.mid); kit.collide(x * sx, z, 1.2, 3); for (let k = 0; k < 120; k++) ledAt.push(new THREE.Vector3((x + (k % 2 ? 0.62 : -0.62)) * sx, 0.42 + Math.floor(Math.random() * 8) * 0.28, z - 1.3 + Math.random() * 2.6)) }
  leds.frustumCulled = false; scene.add(leds)
  for (const [x, z] of [[21.7, -41.2], [8.4, -41.2], [21.7, -31], [8.4, -31]]) crate(x, z)
  const servL = new THREE.PointLight(0xffffff, 0, 9, 1.2); servL.position.set(18 * sx, 2.8, -37.5); scene.add(servL)

  // --- Shutters ---
  const shutters = [3, 8, 13].map((col) => {
    const x = cx(col) * sx, z = cz(5), o = new THREE.Group(); o.position.set(x, 0, z + 1.2); scene.add(o)
    for (let i = 0; i < 12; i++) kit.box(3, 0.26, 0.1, 0, 0.14 + i * 0.285, 0, i % 2 ? m.metal : m.mid, false, o)
    const col8: AABB = { x0: x - 1.5, x1: x + 1.5, z0: z + 1, z1: z + 1.4 }; kit.colliders.push(col8)
    const hit = kit.hitbox(3, 3, 0.3, { label: () => c.shutter, peek: () => c.noPower, use: () => g.sfx.block() }); hit.position.set(x, 1.5, z + 1.3)
    return { o, col8, hit }
  })

  // --- What June left behind ---
  const sparks = new Sparks(scene), glove = new Glove(g)
  glove.box = { x0: -25, x1: 25, z0: -44, z1: 21, y1: 9 }; glove.handHead = c.can; glove.handHint = c.canHint
  function model(id: ItemId | 'fuse') {
    const o = new THREE.Group(), a = lambert(0xc8c8c8), d = m.dark
    const b = (w: number, hh: number, dd: number, x: number, y: number, z: number, mt: THREE.Material = a) => kit.box(w, hh, dd, x, y, z, mt, false, o)
    const y = (r0: number, r1: number, hh: number, x: number, yy: number, z: number, mt: THREE.Material = a) => kit.cyl(r0, r1, hh, x, yy, z, mt, 14, o)
    if (id === 'kettle') { y(0.1, 0.2, 0.26, 0, 0.13, 0); y(0.03, 0.04, 0.24, 0.22, 0.2, 0).rotation.z = -0.8; y(0.04, 0.04, 0.05, 0, 0.29, 0, d); const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 14, Math.PI), d); r.position.y = 0.24; o.add(r) }
    if (id === 'gauge') { y(0.2, 0.2, 0.08, 0, 0.22, 0).rotation.x = Math.PI / 2 - 0.3; y(0.16, 0.16, 0.09, 0, 0.22, 0.01, m.bright).rotation.x = Math.PI / 2 - 0.3; b(0.02, 0.15, 0.02, 0.03, 0.26, 0.07, d).rotation.z = -0.5; y(0.04, 0.04, 0.12, 0, 0.04, 0, d) }
    if (id === 'wheel') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 22), a); r.position.y = 0.3; r.rotation.x = -0.25; o.add(r); for (let i = 0; i < 4; i++) { const s = b(0.04, 0.54, 0.04, 0, 0.3, 0); s.rotation.set(-0.25, 0, i * Math.PI / 4) } }
    if (id === 'log') { b(0.36, 0.07, 0.48, 0, 0.04, 0, d); b(0.33, 0.05, 0.46, 0.02, 0.05, 0, m.bright); b(0.36, 0.02, 0.48, 0, 0.09, 0, d); b(0.2, 0.005, 0.12, 0, 0.102, 0.06, m.bright) }
    if (id === 'boots') for (const s of [-0.13, 0.13]) { y(0.1, 0.09, 0.4, s, 0.22, 0); b(0.17, 0.1, 0.34, s, 0.05, 0.1); b(0.19, 0.03, 0.36, s, 0.01, 0.1, d) }
    if (id === 'radio') { b(0.46, 0.28, 0.14, 0, 0.15, 0); y(0.09, 0.09, 0.02, -0.11, 0.15, 0.08, d).rotation.x = Math.PI / 2; b(0.15, 0.05, 0.02, 0.11, 0.2, 0.08, m.bright); const r = y(0.008, 0.008, 0.5, 0.18, 0.5, 0, m.metal); r.rotation.z = -0.3 }
    if (id === 'belt') for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.24 + i * 0.03, 0.035, 6, 20), d); r.rotation.x = Math.PI / 2 - 0.12 * i; r.position.y = 0.05 + i * 0.07; r.scale.y = 1.25; o.add(r) }
    if (id === 'card') { b(0.42, 0.56, 0.02, 0, 0.3, 0, m.bright).rotation.x = -0.22; for (let i = 0; i < 4; i++) b(0.28 - (i % 2) * 0.06, 0.03, 0.02, -0.03, 0.46 - i * 0.1, -0.02 + i * 0.022, d).rotation.x = -0.22 }
    if (id === 'fuse') { y(0.09, 0.09, 0.42, 0, 0.1, 0, m.bright).rotation.z = Math.PI / 2; for (const s of [-0.2, 0.2]) y(0.11, 0.11, 0.1, s, 0.1, 0, d).rotation.z = Math.PI / 2 }
    // The tag: what the light catches from across a room.
    const tag = b(0.16, 0.1, 0.01, 0.2, 0.46, 0, m.bright); tag.name = 'tag'
    return o
  }
  interface Item { id: ItemId; o: THREE.Group; at: 'out' | 'pack' | 'sack' | 'table' }
  const items: Item[] = [], taken: Partial<Record<RoomId, [number, number, number][]>> = {}
  const spotIn = (r: RoomId) => { const l = taken[r] ??= shuffle(SPOTS[r]); return l.pop() ?? SPOTS[r][0] }
  const carried = () => items.filter((i) => i.at === 'pack')
  const weight = () => carried().reduce((a, i) => a + WEIGHT[i.id], 0)
  const onTable = () => items.filter((i) => i.at === 'table').length
  const found = new Set<ItemId>()
  for (const id of Object.keys(WEIGHT) as ItemId[]) {
    const [x, y, z] = spotIn(ROOM[id]), o = model(id); o.position.set(x * sx, y, z); o.rotation.y = Math.random() * 6; scene.add(o)
    const it: Item = { id, o, at: 'out' }; items.push(it)
    const hit = kit.hitbox(0.9, 0.9, 0.9, {
      label: () => `[${g.verb}] ${c.take}: ${c.items[id].name}`, peek: () => `${c.weight} ${WEIGHT[id]}`,
      use: () => {
        if (!mission.running) return
        if (weight() + WEIGHT[id] > CAP) { g.sfx.block(); g.ui.toast(c.full, c.fullBody); return }
        it.at = 'pack'; o.visible = false; kit.removeInteract(hit); found.add(id)
        g.sfx.pick(); mission.hit(); noise(g.player.pos.x, g.player.pos.z, 4)
        read(c.items[id].name, c.items[id].tag)
      },
    }); hit.position.set(x * sx, y + 0.3, z); hit.name = id
  }
  let reading = 0
  const read = (head: string, text: string) => { g.ui.hand(text, head, c.noted); reading = 9 }
  let fuse: 'out' | 'have' | 'in' = 'out'
  {
    const [x, y, z] = spotIn('shop'), o = model('fuse'); o.position.set(x * sx, y, z); scene.add(o)
    const hit = kit.hitbox(0.9, 0.9, 0.9, { label: () => `[${g.verb}] ${c.take}: ${c.fuse}`, use: () => { if (!mission.running) return; fuse = 'have'; o.visible = false; kit.removeInteract(hit); g.sfx.pick(); mission.hit(); read(c.fuse, c.fuseTag) } })
    hit.position.set(x * sx, y + 0.3, z); hit.name = 'fuse'
  }
  kit.hitbox(1.5, 1.9, 0.6, {
    label: () => power ? c.breaker : fuse === 'have' ? `[${g.verb}] ${c.putFuse}` : c.breaker, peek: () => power ? c.power : fuse === 'have' ? '' : c.noFuse,
    use: () => {
      if (power || !mission.running) return
      if (fuse !== 'have') { g.sfx.block(); return }
      fuse = 'in'; power = true; socket.material = m.bright; lever.rotation.x = 1
      sparks.burst(new THREE.Vector3(15 * sx, 1.6, -20.5), 80, 5); g.sfx.thud(1); g.sfx.alarm(); g.fx.noise = 0.5; g.player.shake = 0.4
      mission.good(c.power, c.powerBody); ear.flow = null
      for (const s of shutters) { kit.colliders.splice(kit.colliders.indexOf(s.col8), 1); kit.removeInteract(s.hit); g.sfx.from(s.o.position, () => g.sfx.creak(), 40) }
      noise(g.player.pos.x, g.player.pos.z, 60)
    },
  }).position.set(15 * sx, 1.5, -20.6)

  // --- The hut: put things down, ring the bell ---
  kit.hitbox(3.4, 1.2, 1.3, {
    label: () => carried().length ? `[${g.verb}] ${c.put}` : c.table, peek: () => carried().length ? '' : c.tableEmpty,
    use: () => {
      const l = carried()
      if (!l.length || !mission.running) return
      const before = onTable()
      for (const i of l) { const n = onTable(); i.at = 'table'; i.o.visible = true; i.o.position.set(hx - 1.95 + (n % 4) * 0.85, 0.97, hz + 1.05 + Math.floor(n / 4) * 0.5); i.o.rotation.y = Math.PI + (n % 3 - 1) * 0.3 }
      g.sfx.stamp(); g.ui.hand(null)
      const n = onTable()
      mission.good(`${c.placed}: ${n}/${QUOTA}`, l.map((i) => c.items[i.id].name).join(' · '))
      if (before < QUOTA && n >= QUOTA) g.ui.toast(c.enough, c.enoughBody)
    },
  }).position.set(hx - 0.6, 1.2, hz + 1.3)
  kit.hitbox(1, 1.2, 1, {
    label: () => dawn ? c.bell : onTable() >= QUOTA ? `[${g.verb}] ${c.bell}` : c.bell, peek: () => onTable() >= QUOTA ? dawn ? '' : c.bellPeek : c.bellEarly,
    use: () => { if (!mission.running || dawn) return; ring = 1; g.sfx.ach(); if (onTable() >= QUOTA) morning() },
  }).position.set(hx + 1.9, 1.7, hz - 1.7)

  // --- Morning: three people, one question each ---
  let dawn = 0, ring = 0, over = -1
  const asks = [0, 1, 2].map((i) => ({ who: i, id: 'kettle' as ItemId, done: false, p: kit.person(hx + 4.6 + i * 1.5, hz - 2.4 + i * 1.3, -0.5 - i * 0.3, 1 - i * 0.04) }))
  for (const a of asks) { kit.colliders.pop(); a.p.visible = false }
  function morning() {
    dawn = 0.001; glove.clear(); ear.grp.visible = guess.grp.visible = false; guess.on = false
    const l = shuffle(items.filter((i) => i.at === 'table'))
    asks.forEach((a, k) => {
      a.id = l[k].id; a.p.visible = true; kit.collide(a.p.position.x, a.p.position.z, 0.7, 0.7)
      const hit = kit.hitbox(0.9, 2, 0.9, {
        label: () => a.done ? c.people[k] : `[${g.verb}] ${c.talk} ${c.people[k]}`, peek: () => a.done ? c.thanks : '',
        use: () => { if (!a.done && mission.running) ask(a) },
      }); hit.position.set(a.p.position.x, 1, a.p.position.z)
    })
    g.ui.orders(null); g.ui.say(c.dawn)
  }
  function ask(a: typeof asks[number]) {
    g.showSheet((root) => root.append(
      h('span', { class: 'label' }, `${c.people[a.who]} ${c.asks}`), h('h2', { class: 'quiet' }, c.items[a.id].ask), h('p', {}, c.give),
      h('div', { class: 'wordlist' }, ...items.filter((i) => i.at === 'table').map((i) => {
        const b = button(c.items[i.id].name, () => {
          g.resume()
          if (i.id !== a.id) { mission.bad(c.wrong, c.wrongBody); read(c.items[i.id].name, c.items[i.id].tag); return }
          a.done = true; i.o.visible = false
          mission.good(c.items[i.id].name, c.thanks)
          if (asks.every((q) => q.done)) over = 0
        })
        b.dataset.w = i.id
        return b
      })),
      h('div', { class: 'actions' }, button(t.resume, () => g.resume())),
    ))
  }

  // --- Cans: the only thing here that is meant to be loud ---
  const cans: Thing[] = []
  for (const [x, z] of [[2.4, -4.2], [-12, -5.2], [13, -4], [-3.5, -10.2], [8.6, -19.6], [-8.8, -13], [-15, -26], [16, -25], [-19, -13], [17, -13], [-10.5, -38.5], [3.4, -32], [16.4, -32.4]]) {
    const o = new THREE.Group(); kit.cyl(0.11, 0.11, 0.3, 0, 0, 0, m.metal, 12, o); kit.cyl(0.115, 0.115, 0.1, 0, 0, 0, m.dark, 12, o)
    o.position.set(x * sx, 0.15, z); scene.add(o); cans.push({ obj: o, kind: 'can', text: c.canText, grip: 0.7 })
  }
  const aimCan = () => glove.best(cans, (q) => { const p = q.obj.position, s = glove.shots.find((k) => k.thing === q); return q === glove.held || (s && !s.still) || !sight(g.player.pos.x, g.player.pos.z, p.x, p.z) ? null : { pos: p, r: 0.4 } }, 7)
  const loud = new Map<Thing, number>()
  glove.onFly = (s, dt) => {
    if (solidAt(s.p.x, s.p.z) || (s.p.z < 0.2 && s.p.z > -3 && s.p.y > 3.2)) { s.p.addScaledVector(s.v, -dt * 1.5); crash(s.p, s.thing); return 'bounce' }
    if (s.p.y < 0.2 && s.v.y < -1.4) crash(s.p, s.thing)
    if (guess.on && Math.hypot(s.p.x - guess.x, s.p.z - guess.z) < 0.7 && s.p.y < 2.5 && !s.hit.has(guess)) { s.hit.add(guess); guess.sure -= 45; g.sfx.clang(); return 'bounce' }
  }
  function crash(p: THREE.Vector3, k: Thing) { if ((loud.get(k) ?? 0) > clockT - 0.25) return; loud.set(k, clockT); noise(p.x, p.z, 17); g.sfx.from(p, () => { g.sfx.clang(); g.sfx.thud(0.5) }, 26) }
  const prompt: Target = { label: () => '', use: () => {} }

  // --- The one that listens: a machine with a horn for a head and no eyes ---
  let clockT = 0, level = 0
  const ear = { grp: new THREE.Group(), x: 0, z: cz(6), yaw: 0, goal: null as [number, number] | null, flow: null as Int16Array | null, hunt: 0, wait: 2, step: 0, legs: [] as THREE.Group[], head: new THREE.Group(), told: false }
  scene.add(ear.grp)
  {
    const e = ear.grp, a = lambert(0x9c9c9c), d = lambert(0x484848)
    kit.box(0.9, 0.7, 1.7, 0, 1.15, 0, a, false, e); kit.box(0.7, 0.5, 0.8, 0, 1.6, -0.35, d, false, e); for (let i = 0; i < 5; i++) kit.box(0.96, 0.05, 0.1, 0, 0.95 + (i % 2) * 0.1, -0.7 + i * 0.35, m.dark, false, e)
    for (const [x, z] of [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.6], [0.5, -0.6]]) { const l = new THREE.Group(); l.position.set(x, 1.1, z); e.add(l); kit.box(0.16, 0.7, 0.2, 0, -0.3, 0.08, d, false, l).rotation.x = -0.3; kit.box(0.12, 0.6, 0.14, 0, -0.78, 0.1, a, false, l).rotation.x = 0.3; kit.box(0.26, 0.08, 0.34, 0, -1.05, 0.06, d, false, l); ear.legs.push(l) }
    ear.head.position.set(0, 1.45, 0.85); e.add(ear.head)
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.1, 1.0, 18, 1, true), lambert(0xe0e0e0, { side: THREE.DoubleSide })); horn.rotation.x = Math.PI / 2; horn.position.z = 0.5; ear.head.add(horn)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.04, 6, 22), m.bright); rim.position.z = 1; ear.head.add(rim)
  }
  // --- The one that is sure ---
  const guess = { grp: new THREE.Group(), on: false, x: 0, z: 0, sure: 100, rest: 10, flow: null as Int16Array | null, key: -1, seen: false, told: false, mut: 0, shown: -1 }
  scene.add(guess.grp); guess.grp.visible = false
  {
    const e = guess.grp, d = lambert(0x6a6a6a)
    kit.cyl(0.14, 0.2, 1.25, 0, 1.5, 0, d, 8, e); for (const s of [-1, 1]) { kit.cyl(0.04, 0.05, 1.0, s * 0.1, 0.5, 0, d, 6, e); kit.cyl(0.035, 0.03, 1.35, s * 0.28, 1.3, 0.1, d, 6, e).rotation.set(-0.12, 0, s * 0.1); for (let f = 0; f < 3; f++) kit.cyl(0.012, 0.006, 0.34, s * 0.34 + (f - 1) * 0.05, 0.5, 0.2, m.metal, 4, e) }
    kit.cyl(0.04, 0.04, 0.3, 0, 2.2, 0, d, 6, e); kit.box(0.78, 0.56, 0.1, 0, 2.5, 0, m.dark, false, e)
  }
  const face = kit.card(0.72, 0.5, 220, (q, w, hh) => {
    const v = Math.max(0, Math.round(guess.sure))
    q.fillStyle = v > 50 ? '#fff' : '#000'; q.fillRect(0, 0, w, hh); q.fillStyle = v > 50 ? '#000' : '#fff'; q.textAlign = 'center'
    q.font = `800 92px ${CANVAS_STENCIL}`; q.fillText(v + '%', w / 2, 94); q.font = `700 30px ${CANVAS_TYPE}`; q.fillText(v > 50 ? c.sure : '...?', w / 2, 134)
  }, guess.grp); face.mesh.position.set(0, 2.5, 0.06)
  const PAPER = 70, sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), PAPER); sheets.frustumCulled = false; scene.add(sheets)
  const bits = Array.from({ length: PAPER }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: Math.random() * 6 }))
  for (const b of bits) { o3.position.copy(b.p); o3.updateMatrix(); sheets.setMatrixAt(bits.indexOf(b), o3.matrix) }

  function noise(x: number, z: number, r: number) {
    if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 2) level = Math.max(level, Math.min(1, r / 13))
    if (dawn || Math.hypot(x - ear.x, z - ear.z) > r || z > -1) return
    const col = colOf(x), row = rowOf(z)
    if (solid(col, row)) return
    if (!ear.hunt && Math.hypot(ear.x - g.player.pos.x, ear.z - g.player.pos.z) < 24) g.sfx.from({ x: ear.x, y: 1, z: ear.z }, () => g.sfx.growl(), 30)
    ear.hunt = 1; ear.wait = 0; ear.goal = [col, row]; ear.flow = flow(col, row)
    if (!ear.told && Math.hypot(ear.x - g.player.pos.x, ear.z - g.player.pos.z) < 18) { ear.told = true; g.radioOnce('l5ear', c.earRadio) }
  }
  /** Walk one creature along a flow field towards tile centres. Returns metres moved. */
  function walk(e: { x: number; z: number }, f: Int16Array, sp: number, dt: number) {
    const col = colOf(e.x), r = rowOf(e.z), here = f[r * W + col]
    let nc = col, nr = r
    if (here > 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f[(r + dy) * W + col + dx]; if (v >= 0 && v < here && col + dx >= 0 && col + dx < W) { nc = col + dx; nr = r + dy; break } }
    const dx = cx(nc) - e.x, dz = cz(nr) - e.z, d = Math.hypot(dx, dz), s = Math.min(d, sp * dt)
    if (d > 0.01) { e.x += dx / d * s; e.z += dz / d * s }
    return { s, dx, dz, there: here <= 0 && d < 0.15 }
  }
  let caughtN = 0
  const sacks: { o: THREE.Object3D; hit: THREE.Object3D }[] = []
  function caught(by: 'ear' | 'guess') {
    const p = g.player.pos, l = carried()
    caughtN++
    if (l.length) {
      const o = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), m.metal); s.scale.y = 0.8; s.position.y = 0.3; o.add(s); kit.cyl(0.08, 0.14, 0.2, 0, 0.66, 0, m.bright, 8, o); o.position.set(p.x, 0, p.z); scene.add(o)
      l.forEach((i) => { i.at = 'sack' })
      const hit = kit.hitbox(1.1, 1.1, 1.1, {
        label: () => `[${g.verb}] ${c.sack}`, peek: () => c.sackPeek,
        use: () => { if (weight() + l.reduce((a, i) => a + WEIGHT[i.id], 0) > CAP) { g.sfx.block(); g.ui.toast(c.full, c.fullBody); return } l.forEach((i) => { i.at = 'pack' }); o.removeFromParent(); kit.removeInteract(hit); sacks.splice(sacks.findIndex((q) => q.o === o), 1); g.sfx.pick(); mission.hit() },
      }); hit.position.set(p.x, 0.6, p.z); sacks.push({ o, hit })
    }
    glove.drop()
    g.sfx.scream(); g.player.place(hx + 1.5, hz - 0.6, 0)
    mission.bad(by === 'ear' ? c.caughtEar : c.caughtGuess, by === 'ear' ? c.caughtEarBody : c.caughtGuessBody)
    g.ui.say([by === 'ear' ? c.hintEar : c.hintGuess])
    g.fx.noise = 1.3; g.fx.flash = g.reduceMotion ? 0 : 0.1; g.player.shake = 0.8
    guess.on = guess.grp.visible = false; guess.rest = 20
    ear.x = cx(8); ear.z = cz(6); ear.hunt = 0; ear.goal = null; ear.wait = 3
  }

  // --- Floor plan, drawn as the player walks ---
  const seen = new Set<number>(), rooms = new Set<RoomId>()
  const roomAt = (x: number, z: number) => { const col = colOf(x * sx), r = rowOf(z); return (Object.keys(AREA) as RoomId[]).find((k) => { const a = AREA[k]; return col >= a[0] && col <= a[1] && r >= a[2] && r <= a[3] }) }
  function plan() {
    if (!mission.running || g.mode !== 'play') return
    g.showSheet((root) => {
      const cv = document.createElement('canvas'), K = 44; cv.width = W * K; cv.height = (D + 1) * K; cv.className = 'plan'
      const q = cv.getContext('2d')
      if (q) {
        const s = getComputedStyle(document.documentElement), ink = s.getPropertyValue('--ink')
        q.fillStyle = q.strokeStyle = ink; q.lineWidth = 4
        for (let r = 0; r < D; r++) for (let col = 0; col < W; col++) {
          const k = r * W + col, x = col * K, y = r * K
          if (!seen.has(k)) { q.globalAlpha = 0.3; q.fillRect(x + K / 2 - 2, y + K / 2 - 2, 4, 4); q.globalAlpha = 1; continue }
          if (solid(col, r) && grid[r][col] !== '#') { q.globalAlpha = 0.25; q.fillRect(x + 4, y + 4, K - 8, K - 8); q.globalAlpha = 1 }
          if (grid[r][col] === '#') continue
          for (const [dx, dy, x0, y0, x1, y1] of [[1, 0, K, 0, K, K], [-1, 0, 0, 0, 0, K], [0, 1, 0, K, K, K], [0, -1, 0, 0, K, 0]]) if (grid[r + dy]?.[col + dx] === '#') { q.beginPath(); q.moveTo(x + x0, y + y0); q.lineTo(x + x1, y + y1); q.stroke() }
        }
        q.textAlign = 'center'; q.font = `800 30px ${CANVAS_STENCIL}`
        for (const k of rooms) { const a = AREA[k], mid = (a[0] + a[1]) / 2, x = ((mir ? 16 - mid : mid) + 0.5) * K, y = (a[2] + a[3] + 1) / 2 * K + (k === 'hall' ? 66 : 10); q.fillText(c.rooms[k][0], x, y, (a[1] - a[0] + 1) * K - 8) }
        const at = (x: number, z: number): [number, number] => [(x / U + 8.5) * K, (z / U + 15) * K]
        for (const k of sacks) { const [x, y] = at(k.o.position.x, k.o.position.z); q.beginPath(); q.arc(x, y, 11, 0, 7); q.fill() }
        const [x, y] = at(g.player.pos.x, Math.min(1.5, g.player.pos.z)); q.lineWidth = 7; q.beginPath(); q.moveTo(x - 11, y - 11); q.lineTo(x + 11, y + 11); q.moveTo(x + 11, y - 11); q.lineTo(x - 11, y + 11); q.stroke()
        q.fillText(c.you, x, y - 18)
      }
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', [...rooms].map((k) => c.rooms[k][0]).join(', '))
      root.append(h('span', { class: 'label' }, c.map), cv, h('p', {}, c.mapBody), h('div', { class: 'actions' }, button(t.resume, () => g.resume(), 'primary')))
    })
  }

  fieldNotes(g, 'l5', [[8.5, 9], [-9.3 * sx, -10.2], [20.5, -4.5]])
  // The torch: lags a little behind the view, like a hand does.
  const torch = kit.spot({ x: 0, y: 1.4, z: 10 }, { x: 0, y: 1, z: 0 }, 0, 0.64, true, 28); torch.penumbra = 0.7
  const aim = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3()
  kit.shadowsOn()
  water.castShadow = false
  g.camera.traverse((o) => { o.castShadow = false })

  let left = NIGHT, stepT = 0, flashT = 6, flash = 0, rainT = 0, humT = 0, went = false, flick = 1, boomT = -1
  const mission = new Mission(g, 'l5', c.mission, {
    begin: () => { left = NIGHT },
    step: () => dawn ? 3 : !found.size && fuse === 'out' ? 0 : !power ? 1 : 2,
    clear: () => { g.ui.orders(null); g.ui.hand(null); glove.clear(); g.fx.dark = 0 },
    achs: ['handover'],
    stats: () => [[`${onTable() + carried().length}/${items.length}`, c.statItems], [String(caughtN), c.caughtStat]],
    cleared: () => { if (mission.miss === 0) g.unlock('handover') },
  })

  return {
    id: 'l5', title: t.floors.l5, music: 'night', bounds: { x0: -25, x1: 25, z0: -44, z1: 21.4 }, spawn: [0, 12, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    key: (code) => { if (code === 'KeyM') plan() },
    get answers() {
      const p = g.player.pos
      return { field: JSON.stringify({
        grid: grid.map((r, i) => r.map((_, k) => solid(k, i) ? '#' : '.').join('')), power, fuse, dawn: dawn > 0, weight: weight(), table: onTable(), over: over >= 0,
        goals: kit.interact.filter((o) => o.name).map((o) => ({ id: o.name, x: o.position.x, y: o.position.y, z: o.position.z, w: WEIGHT[o.name as ItemId] ?? 0, deep: o.position.z < -30 })), sacks: sacks.map((s) => ({ x: s.o.position.x, y: 0.6, z: s.o.position.z })),
        breaker: { x: 15 * sx, y: 1.5, z: -20.6 }, hut: { x: hx - 0.6, y: 1.1, z: hz + 1.3 }, bell: { x: hx + 1.9, y: 1.7, z: hz - 1.7 },
        guess: guess.on ? { x: guess.x, y: 2.2, z: guess.z, see: sight(p.x, p.z, guess.x, guess.z) } : null, ear: { x: ear.x, z: ear.z, hunt: ear.hunt }, asks: asks.map((a) => a.id),
      }) }
    },
    reach() {
      if (!mission.running || glove.busy || glove.held || dawn) return null
      const q = aimCan()
      if (!q) return null
      prompt.label = () => `[${g.verb}] ${c.throwCan}: ${c.can}`
      prompt.use = () => { glove.pull(q); reading = 0 }
      return prompt
    },
    useAir() { if (glove.held && !glove.busy) glove.fling(17, null, 0.7); else if (g.input.isTouch) plan() },
    objective() {
      if (!mission.running) return t.doneObj
      if (over >= 0) return c.objEnd
      if (dawn) return c.objPeople
      if (weight() >= CAP - 1 || (carried().length && onTable() + carried().length >= QUOTA)) return c.objBack
      if (onTable() >= QUOTA) return c.objBell
      if (!found.size && fuse === 'out') return c.objIn
      if (!power && fuse === 'have') return c.objBreaker
      if (!power && found.size >= 2) return c.objFuse
      return power ? c.objDeep : c.objShallow
    },
    update(dt, time, active) {
      const p = g.player.pos, out = p.z > -0.5, live = mission.tick(dt, active)
      clockT += dt
      if (live && !dawn) {
        left -= dt * g.pace
        if (left <= 0) { left = NIGHT / 4; mission.bad(c.six, c.sixBody) }
        const mins = Math.floor((1 - left / NIGHT) * 480), hh = (22 + Math.floor(mins / 60)) % 24
        mission.hud([[c.table, `${onTable()}/${QUOTA}`]], items.map((i) => i.at === 'table' ? true : undefined))
        g.ui.orders([
          { id: 1, text: `${c.pack} ${weight()}/${CAP}`, marks: [{ g: '◆', done: false }], left: weight() / CAP, here: false, busy: false, calm: true },
          { id: 2, text: c.noise, marks: [{ g: '◉', done: false }], left: level, here: level > 0.6, busy: false, calm: true },
          { id: 3, text: `${String(hh).padStart(2, '0')}:${String(Math.floor(mins % 60 / 10) * 10).padStart(2, '0')} → 06:00`, marks: [{ g: '◔', done: false }], left: left / NIGHT, here: false, busy: false, calm: left / NIGHT > 0.2 },
        ])
        if (glove.held) reading = 0
        else if (reading > 0) { reading -= dt; if (reading <= 0) g.ui.hand(null) }
        g.player.load = 1 - weight() * 0.085
        // --- What the player sounds like ---
        const room = roomAt(p.x, p.z), wet = room === 'store'
        level = Math.max(0, level - dt * 1.6); stepT -= dt
        const gait = g.player.gait
        if (g.player.landed > 4) noise(p.x, p.z, 9)
        if (stepT <= 0 && gait !== 'still' && g.player.grounded) {
          stepT = gait === 'run' ? 0.28 : 0.42
          noise(p.x, p.z, (gait === 'run' ? 13 : gait === 'walk' ? 6 + weight() * 0.5 : 0.8) * (wet ? 1.5 : 1))
          if (wet) g.sfx.drip()
        }
        if (room && !rooms.has(room)) { rooms.add(room); mission.calm(); g.ui.toast(c.rooms[room][0], c.rooms[room][1]) }
        for (let r = -1; r <= 1; r++) for (let k = -1; k <= 1; k++) if (!out) seen.add((rowOf(p.z) + r) * W + colOf(p.x) + k)
        if (!out && !went) { went = true; mission.calm() }

        // --- The one that listens ---
        const de = Math.hypot(ear.x - p.x, ear.z - p.z)
        if (ear.wait > 0) { ear.wait -= dt; ear.head.rotation.y = Math.sin(time * 2.2) * 0.8 } else {
          if (!ear.goal || !ear.flow) {
            // Wanders, more often than not somewhere near the player.
            for (let i = 0; i < 40; i++) { const col = 1 + Math.floor(Math.random() * 15), r = 1 + Math.floor(Math.random() * 13), d = Math.hypot(cx(col) - p.x, cz(r) - p.z); if (!solid(col, r) && (i > 25 || (d < 26 && d > 7))) { const f = flow(col, r); if (f[rowOf(ear.z) * W + colOf(ear.x)] > 0) { ear.goal = [col, r]; ear.flow = f; break } } }
          }
          if (ear.flow) {
            const w = walk(ear, ear.flow, (ear.hunt ? 5 : 1.7) * Math.sqrt(g.pace), dt)
            if (w.there) { ear.goal = null; ear.flow = null; ear.wait = ear.hunt ? 2.4 : 1.5 + Math.random() * 3.5; ear.hunt = 0 } else {
              const want = Math.atan2(w.dx, w.dz); ear.yaw += Math.atan2(Math.sin(want - ear.yaw), Math.cos(want - ear.yaw)) * Math.min(1, dt * 6)
              ear.step += w.s
              if (ear.step > (ear.hunt ? 1.7 : 1.1)) { ear.step = 0; g.sfx.from({ x: ear.x, y: 0, z: ear.z }, () => g.sfx.stomp(), 22); if (de < 6) g.player.shake = Math.max(g.player.shake, 0.12) }
            }
            ear.head.rotation.y *= 1 - Math.min(1, dt * 4)
          }
        }
        if (de < 1.05 && !out) { caught('ear'); return }

        // --- The one that is sure ---
        if (!guess.on) {
          if (found.size && !out) guess.rest -= dt * g.pace
          if (guess.rest <= 0) {
            const f = flow(colOf(p.x), rowOf(p.z)), l: number[] = []
            f.forEach((v, k) => { if (v >= 5 && v <= 10 && !sight(p.x, p.z, cx(k % W), cz(Math.floor(k / W)))) l.push(k) })
            if (l.length) { const k = l[Math.floor(Math.random() * l.length)]; Object.assign(guess, { on: true, x: cx(k % W), z: cz(Math.floor(k / W)), sure: 100, key: -1 }); guess.grp.visible = true } else guess.rest = 2
          }
        } else {
          const dg = Math.hypot(guess.x - p.x, guess.z - p.z), to = dir.set(guess.x, 1.7, guess.z).sub(g.camera.position), ang = to.angleTo(new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion)), clear = sight(p.x, p.z, guess.x, guess.z)
          guess.seen = clear && ang < 0.86 && dg < 26
          if (guess.seen) {
            if (!guess.told) { guess.told = true; g.radioOnce('l5guess', c.guessRadio) }
            if (ang < 0.36 && dg < 18) guess.sure -= dt * 30 / Math.sqrt(g.pace)
          } else {
            guess.sure = Math.min(100, guess.sure + dt * 12)
            const key = rowOf(p.z) * W + colOf(p.x)
            if (out) { guess.rest = 12; guess.on = guess.grp.visible = false } else {
              if (key !== guess.key) { guess.key = key; guess.flow = flow(colOf(p.x), rowOf(p.z)) }
              const sp = 3.1 * Math.sqrt(g.pace)
              if (clear && dg < 4) { guess.x += (p.x - guess.x) / dg * sp * dt; guess.z += (p.z - guess.z) / dg * sp * dt } else if (guess.flow) walk(guess, guess.flow, sp, dt)
              guess.mut -= dt
              if (guess.mut <= 0) { guess.mut = 0.34; g.sfx.from({ x: guess.x, y: 2, z: guess.z }, () => g.sfx.mutter(), 17) }
            }
          }
          const v = Math.round(guess.sure)
          if (v !== guess.shown) { guess.shown = v; face.redraw() }
          if (guess.sure <= 0) {
            for (const b of bits) { b.p.set(guess.x + (Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 2.2, guess.z + (Math.random() - 0.5) * 0.5); b.v.set((Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3) }
            guess.on = guess.grp.visible = false; guess.rest = 24; g.sfx.from({ x: guess.x, z: guess.z }, () => g.sfx.glass(), 20); g.fx.hold = 0.05
            mission.good(c.gone, c.goneBody)
          } else if (dg < 1.05 && !guess.seen) { caught('guess'); return }
        }
      } else if (live) mission.hud([], asks.map((a) => a.done ? true : undefined))

      // --- Creatures, drawn ---
      ear.grp.position.set(ear.x, Math.abs(Math.sin(clockT * (ear.hunt ? 10 : 4))) * 0.05, ear.z); ear.grp.rotation.y = ear.yaw
      ear.legs.forEach((l, i) => { l.rotation.x = ear.wait > 0 ? 0 : Math.sin(clockT * (ear.hunt ? 12 : 5) + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 })
      ear.head.rotation.x = ear.hunt ? -0.1 : 0.15 + Math.sin(time * 1.3) * 0.12
      guess.grp.position.set(guess.x, 0, guess.z); if (!guess.seen) guess.grp.rotation.y = Math.atan2(p.x - guess.x, p.z - guess.z)
      const shaky = guess.on && guess.seen ? (1 - guess.sure / 100) * 0.06 : 0; guess.grp.position.x += (Math.random() - 0.5) * shaky
      let moved = false
      bits.forEach((b, i) => { if (b.p.y < 0.02) return; moved = true; b.v.y -= dt * 2.4; b.v.multiplyScalar(1 - dt * 1.2); b.p.addScaledVector(b.v, dt); b.r += dt * 4; if (b.p.y < 0.03) b.p.y = 0.015; o3.position.copy(b.p); o3.rotation.set(b.p.y < 0.02 ? -Math.PI / 2 : b.r, b.r * 0.7, 0); o3.updateMatrix(); sheets.setMatrixAt(i, o3.matrix) })
      if (moved) sheets.instanceMatrix.needsUpdate = true

      // --- Light: the torch, the weather, the morning ---
      if (dawn) { dawn = Math.min(1, dawn + dt * 0.12); (scene.background as THREE.Color).setScalar(dawn * 0.82); scene.fog?.color.setScalar(dawn * 0.82) }
      dir.set(0, 0, -1).applyQuaternion(g.camera.quaternion); aim.lerp(dir, 1 - Math.exp(-dt * 12)).normalize()
      torch.position.copy(g.camera.position).add(dir.set(0.2, -0.15, -0.75).applyQuaternion(g.camera.quaternion)); torch.target.position.copy(torch.position).addScaledVector(aim, 6)
      const threat = guess.on ? Math.max(0, 1 - Math.hypot(guess.x - p.x, guess.z - p.z) / 9) : 0
      flick += ((Math.random() < threat * 0.35 ? 0.25 : 1) - flick) * Math.min(1, dt * 30)
      // Like an eye adjusting: a wall in front of your nose does not burn out.
      let far = 0.5; while (far < 11 && !solidAt(p.x + aim.x * far, p.z + aim.z * far)) far += 0.5
      const want = Math.min(26, 4 + far * (aim.y < -0.35 ? 1.1 : 2.1)) * flick * (1 - dawn)
      torch.intensity += (want - torch.intensity) * Math.min(1, dt * 9)
      flashT -= dt; flash = Math.max(0, flash - dt * 3)
      if (flashT <= 0 && !dawn) { flashT = 9 + Math.random() * 14; flash = g.reduceMotion ? 0.25 : 1; boomT = 0.6 + Math.random() }
      if (boomT > 0) { boomT -= dt; if (boomT <= 0) g.sfx.from({ x: p.x, y: out ? 5 : 14, z: p.z }, () => g.sfx.thunder(), 22) }
      const bolt = flash > 0.75 || (flash > 0.35 && flash < 0.5) ? 1 : 0
      hemi.intensity += ((out ? 0.2 + dawn * 0.75 : power ? 0.05 : 0.02) + bolt * (out ? 0.7 : 0) - hemi.intensity) * Math.min(1, dt * (bolt ? 40 : 5))
      sky.intensity = out ? 0.16 + dawn * 1.1 + bolt * 1.6 : 0
      moon.intensity = 16 + bolt * 60; g.lamp.intensity = out ? 0.9 : 0.6
      g.fx.dark = out ? 0 : 1
      const fog = scene.fog as THREE.Fog; fog.near = out ? 14 : 8; fog.far = out ? 56 : 30
      beacon.visible = !dawn && Math.sin(time * 2.4) > -0.2
      for (const s of shutters) if (power && s.o.position.y < 3.2) s.o.position.y += dt * 0.9
      rotor.rotation.x += dt * (power ? 5 : 0.15)
      swing.rotation.z = Math.sin(time * 1.1) * 0.22; swingL.intensity = power ? (Math.sin(time * 23) > -0.92 ? 3.4 : 0.6) : 0
      servL.intensity = power ? 2.2 : 0; deskL.intensity = 4.5 + Math.sin(time * 9) * 0.2
      chair.rotation.y = 0.4 + Math.sin(time * 0.4) * 0.5
      for (const q of chains) q.q.rotation.z = Math.sin(time * 1.2 + q.s) * 0.06
      for (let i = 0; i < LN; i++) { const on = power ? Math.sin(time * (3 + i % 5) + i * 1.7) > -0.2 : i % 37 === 0 && Math.sin(time * 2 + i) > 0.6; o3.rotation.set(0, 0, 0); o3.position.copy(ledAt[i]); if (!on) o3.position.y = -5; o3.updateMatrix(); leds.setMatrixAt(i, o3.matrix) }
      leds.instanceMatrix.needsUpdate = true
      if (Math.abs(p.x - water.position.x) < 12 && p.z < -24) { const a = water.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 2.1 + time * 1.6) * 0.03 + Math.sin(a.getY(i) * 2.7 - time * 1.2) * 0.03); a.needsUpdate = true; water.geometry.computeVertexNormals() }
      for (const i of items) if (i.at === 'out') { const tag = i.o.getObjectByName('tag'); if (tag) tag.rotation.y = time * 2 }

      // --- Rain and room tone ---
      drops.visible = p.z > -6 && dawn < 0.5; drops.position.set(p.x, 0, Math.max(p.z, 15.3))
      if (drops.visible) { for (let i = 0; i < RN; i++) { let y = rain[i * 6 + 1] - dt * 13; if (y < 0) y += 9; rain[i * 6 + 1] = y; rain[i * 6 + 4] = y - 0.5 } rainGeo.attributes.position.needsUpdate = true }
      rainT -= dt; humT -= dt
      if (rainT <= 0 && dawn < 0.5) { rainT = 1.5; g.sfx.rain(out ? 1 : 0.28) }
      if (humT <= 0 && !out) { humT = 2.2; if (power) g.sfx.from({ x: 0, y: 2, z: HZ }, () => g.sfx.hum(), 24); else if (Math.random() < 0.4) g.sfx.from({ x: p.x + (Math.random() - 0.5) * 18, y: 3, z: p.z - Math.random() * 10 }, () => (Math.random() < 0.5 ? g.sfx.creak() : g.sfx.drip()), 16) }
      ring = Math.max(0, ring - dt * 0.6); bell.rotation.z = Math.sin(time * 16) * ring * 0.5

      // --- The last picture: it runs, window by window ---
      if (over >= 0) {
        const was = over; over += dt
        windows.forEach((w, i) => { const at = 0.5 + i * 0.32; if (was < at && over >= at) { w.material = m.bright; g.sfx.from({ x: p.x, y: 1, z: p.z - 3 }, () => g.sfx.thud(0.5)) } })
        if (was < 4 && over >= 4 && mission.running) mission.finish()
      }
      glove.update(dt); sparks.update(dt); alive.update(dt, time)
    },
  }
}
