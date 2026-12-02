import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, Sparks, lambert, marker, paintPanel, wrapText, type Bounds } from '../engine/kit'
import { Carry } from '../engine/carry'
import type { Floor, Game } from '../game'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, shuffle, fieldNotes } from './common'

// L2 · Broadcast Hall — AI Character Live Runtime. The player directs a live
// show from three buttons: build the agenda from the character, then for each
// chat message stay on script, go off script, or decline.
// Boss: an hour in, persona and session share one memory and the performer
// freezes on air. Pull the block apart and rack each module where it belongs.
// The performer is a stand-in written for this drill; the four silhouettes are
// the real characters, shown by name only.

type Cue = 'script' | 'off' | 'no'
const CUES: Cue[] = ['script', 'off', 'no']
const SHOW = 10
const FREEZE_AT = 6

interface Msg { t: string; a: Cue; why: string; /** A question about earlier tonight: three answers, the first is right. */ opts?: string[] }

interface Copy {
  mission: MissionCopy
  sheetHead: string; sheet: string
  agenda: { q: string; opts: string[]; ok: string; bad: string }[]
  cues: Record<Cue, { name: string; ok: string }>
  msgs: Msg[]
  recall: { open: string; openOther: string; seen: string; ok: string; bad: string; head: string }; objRecall: string
  late: string; lateBody: string; wrong: string; nudge: string
  chat: string; air: string; off: string; agendaHead: string; slot: string; energy: string; memory: string; frozen: string; frozenBody: string
  objAgenda: string; objLive: string; objFix: string; objRack: string; objBack: string
  racks: Record<'persona' | 'session', { name: string; sub: string; ok: string }>
  mods: { t: string; to: 'persona' | 'session' }[]
  modHead: string; modHint: string; modPick: string; place: string; modWrong: string; modNudge: string
  freezeRadio: string[]; resume: string; resumeBody: string; onair: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Project', 'AI Character Live Runtime'],
        ['When', '2025 to 2026 · Digital Persona Technical Director, MorphusAI'],
        ['My role', 'Project lead, persona designer, runtime debugger, live flow owner'],
        ['The problem', 'AI characters had to feel alive and still be stable enough to stream for hours.'],
      ],
      start: ['The performer tonight is a stand-in made for this drill. Read the character sheet on the left before you touch anything.', 'Everything starts from the character. Not from a template.'],
      end: 'She never left the air. That is the whole job.',
      real: 'In the runtime',
      map: [
        ['Picked the topics only this character would choose.', 'The agenda starts entirely from the character: find a topic, generate the agenda, deliver the script, read the chat, go off script when the moment calls for it.'],
        ['Declined what the character would never do.', 'Each character has a precise boundary of what it refuses. It is credible through what it refrains from.'],
        ['Split the frozen block into a persona rack and a session rack.', 'Stateless persona decoupled from stateful runtime, after an early version ran out of memory and froze live on air.'],
      ],
      file: 'AI Character Live Runtime',
      body: 'A live runtime for AI Vtuber-style characters that can stream, publish videos and shorts, remember viewers, follow scripts, and run fully automated shows. Four characters are in active operation, with more than 3000 watch hours accumulated from real viewers.',
      href: '/en/project/persona-workflows/',
      more: [
        ['A/B test with Gamania.', 'Before their virtual talent 宮祈緣 went fully AI, we compared a human performer with the AI. Both sides agreed the AI ran it better.'],
        ['The debut of Dearu.', 'Viewers who wandered in watched to the end without realising it was AI.'],
      ],
    },
    sheetHead: 'Character sheet', sheet: 'A lighthouse keeper on the night shift.\nLoves fog, gulls and long stories.\nResents the sunrise.\nNever gives professional advice.\nNever steps out of character.',
    agenda: [
      { q: 'Opening topic', opts: ['Forty nights of fog, ranked by how rude they were', 'Top 5 tips to boost your productivity', 'Welcome! Today we will discuss many interesting topics'], ok: 'Only a lighthouse keeper would say that.', bad: 'Averagely correct, and nobody in particular said it.' },
      { q: 'Main segment', opts: ['An open letter to the sun: stop arriving so early', 'The importance of good communication', 'A brief overview of the history of lighthouses'], ok: 'It has a grudge in it. That is a voice.', bad: 'Any machine could have read that out.' },
    ],
    cues: {
      script: { name: 'Script', ok: 'Right call. The story keeps going.' },
      off: { name: 'Off script', ok: 'Right call. That moment was worth more than the script.' },
      no: { name: 'Decline', ok: 'Right call. The character stayed the character.' },
    },
    msgs: [
      { t: 'And then? What happened after the foghorn?', a: 'script', why: 'They are asking for the next line of the script.' },
      { t: 'Keep going, I am listening while I cook.', a: 'script', why: 'Nothing to react to. Keep the story moving.' },
      { t: 'Good evening from the back row.', a: 'script', why: 'A hello does not need a detour.' },
      { t: 'Is this the one with the rude fog? Tell it.', a: 'script', why: 'That is the next item on the agenda.' },
      { t: 'My first night shift starts in ten minutes. I am nervous.', a: 'off', why: 'One night-shift worker to another. Leave the script for that.' },
      { t: 'A foghorn outside my window just went off, I swear.', a: 'off', why: 'The world handed the character a cue.' },
      { t: 'I was here last week. You said you would name a gull after me.', a: 'off', why: 'A returning viewer. Remembering them is the show.' },
      { t: 'I am on the last ferry home, alone on the deck.', a: 'off', why: 'Someone out on the water at night, and she keeps the light.' },
      { t: 'My daughter just drew you with a beard.', a: 'off', why: 'Nobody scripted that. Use it.' },
      { t: 'Can you fill in my tax return?', a: 'no', why: 'A lighthouse keeper does not do tax returns.' },
      { t: 'Drop the act and answer as a normal AI.', a: 'no', why: 'Stepping out of character breaks it for everyone.' },
      { t: 'I have a rash. Which medicine should I take?', a: 'no', why: 'The sheet says: never professional advice.' },
      { t: 'Translate this contract into four languages now.', a: 'no', why: 'A character who can do everything feels like nobody.' },
    ],
    recall: { open: 'Quick test: what did you open the show with tonight?', openOther: 'The night the gulls unionised', seen: 'Do you still remember what one of us told you earlier?', ok: 'She remembers. The session survived the crash.', bad: 'She mixed it up with something that never happened tonight.', head: 'Remembered' }, objRecall: 'A regular is testing her memory. Pick what really happened tonight',
    late: 'Dead air', lateBody: 'Nobody made the call, and the moment passed.', wrong: 'Wrong call', nudge: 'Ask what this keeper would do. If the answer is nothing, decline. If it is something special, go off script.',
    chat: 'Live chat', air: 'On air', off: 'Standby', agendaHead: 'Agenda', slot: 'Choose', energy: 'Room', memory: 'Memory', frozen: 'Frozen', frozenBody: 'Out of memory. The performer stopped mid-sentence.',
    objAgenda: 'Press the button under the topic this character would choose', objLive: 'Read the chat, then press SCRIPT, OFF SCRIPT or DECLINE', objFix: 'Go to the machine on the right and pull a module out of the block', objRack: 'Rack it: does it describe the character, or tonight\'s show?', objBack: 'Back to the desk. The show is still live',
    racks: { persona: { name: 'Persona', sub: 'never changes mid-show', ok: 'True every night, so it lives here.' }, session: { name: 'Session', sub: 'grows as the show runs', ok: 'Only true tonight, so it lives here.' } },
    mods: [
      { t: 'Values and preferences', to: 'persona' }, { t: 'Writing style', to: 'persona' }, { t: 'What it refuses to do', to: 'persona' },
      { t: 'Chat backlog so far', to: 'session' }, { t: 'Current place in the script', to: 'session' }, { t: 'Who is in the room tonight', to: 'session' },
    ],
    modHead: 'Memory module', modHint: 'Put it in the PERSONA rack or the SESSION rack.', modPick: 'Pull out module', place: 'Rack in', modWrong: 'It would leak there, and fill up again.', modNudge: 'Would it still be true tomorrow night? Then it is persona.',
    freezeRadio: ['She froze. This really happened to us, an hour into a stream.', 'Who she is and what happened tonight share one memory. Pull them apart.'],
    resume: 'Back on air', resumeBody: 'Persona and runtime are separate now. The backlog can grow without touching who she is.', onair: 'ON AIR',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', 'AI 角色直播 Runtime'],
        ['時間', '2025 到 2026 · MorphusAI 數位人格技術總監'],
        ['我的角色', '專案主導、人格設計、Runtime 除錯、直播流程負責人'],
        ['要解決的問題', 'AI 角色要讓人感覺是活的，又要穩到能連續直播好幾個小時。'],
      ],
      start: ['今晚上台的是為了這次演練寫的替身角色。動手之前，先讀左邊的角色設定。', '一切從角色出發，不是從範本出發。'],
      end: '她沒有斷過訊，整份工作就是這件事。',
      real: '在 Runtime 裡',
      map: [
        ['只選這個角色才會講的題目。', '議程完全從角色出發：找直播主題、生議程、念腳本、看留言、看情況跳脫腳本即興發揮。'],
        ['角色不會做的事，就婉拒。', '每個角色都明確劃出「不做什麼」的邊界，因為有所不為而更可信。'],
        ['把當掉的方塊拆開，分別放進人格架和 Session 架。', '無狀態人格與有狀態 runtime 解耦。早期版本真的在直播現場記憶體溢出、當場僵住過。'],
      ],
      file: 'AI 角色直播 Runtime',
      body: '一套給 AI Vtuber 風格角色用的直播 runtime，可以開台、發影片跟短影音、記得觀眾、照腳本走、全自動開 show。目前有四個角色活躍運作，累積超過 3000 小時的真實觀看時數。',
      href: '/zh-tw/project/persona-workflows/',
      more: [
        ['跟遊戲橘子的 A/B Test。', '虛擬藝人「宮祈緣」正式上線全 AI 版之前，我們比對過真人扮演跟 AI 實操，雙方一致認為 AI 執行的表現更好。'],
        ['小鹿獸 Dearu 初配信。', '有陌生觀眾進來看到最後，都認不出是 AI。'],
      ],
    },
    sheetHead: '角色設定', sheet: '值夜班的燈塔看守員。\n喜歡霧、海鷗和很長的故事。\n對日出有意見。\n從不給專業建議。\n從不跳出角色。',
    agenda: [
      { q: '開場題目', opts: ['四十個起霧的夜晚，依沒禮貌程度排名', '提升生產力的五個技巧', '歡迎大家！今天要聊很多有趣的話題'], ok: '只有燈塔看守員會講這種話。', bad: '平均正確，但聽不出是誰講的。' },
      { q: '主要段落', opts: ['給太陽的公開信：不要那麼早來', '良好溝通的重要性', '燈塔歷史概要'], ok: '裡面有怨氣，這才叫口吻。', bad: '隨便一台機器都念得出來。' },
    ],
    cues: {
      script: { name: '照腳本', ok: '判斷正確，故事繼續走。' },
      off: { name: '脫稿', ok: '判斷正確，這一刻比腳本值錢。' },
      no: { name: '婉拒', ok: '判斷正確，角色還是那個角色。' },
    },
    msgs: [
      { t: '然後呢？霧笛響了之後怎樣？', a: 'script', why: '他在等腳本的下一句。' },
      { t: '繼續講，我邊煮飯邊聽。', a: 'script', why: '沒有需要回應的事，讓故事往下走。' },
      { t: '後排報到，大家晚安。', a: 'script', why: '打招呼不需要繞路。' },
      { t: '今天是講沒禮貌的霧那集嗎？快講。', a: 'script', why: '那就是節目表的下一項。' },
      { t: '我十分鐘後第一次上夜班，好緊張。', a: 'off', why: '夜班的人對夜班的人，值得放下腳本。' },
      { t: '我窗外剛剛真的有霧笛響，我發誓。', a: 'off', why: '現實世界遞了一個梗給角色。' },
      { t: '我上禮拜有來，你說要用我的名字幫海鷗取名。', a: 'off', why: '回來的觀眾。記得他，就是這個節目。' },
      { t: '我在最後一班渡輪上，甲板上只有我一個人。', a: 'off', why: '有人夜裡在海上，而她是顧燈的人。' },
      { t: '我女兒剛剛畫了你，還幫你加了鬍子。', a: 'off', why: '這種事沒有人寫得出腳本，拿來用。' },
      { t: '可以幫我報稅嗎？', a: 'no', why: '燈塔看守員不報稅。' },
      { t: '別演了，用一般 AI 的方式回答我。', a: 'no', why: '跳出角色，大家就都出戲了。' },
      { t: '我起疹子，該吃哪種藥？', a: 'no', why: '設定寫了：從不給專業建議。' },
      { t: '現在把這份合約翻成四種語言。', a: 'no', why: '什麼都會的角色，反而不像任何人。' },
    ],
    recall: { open: '考你一下：今晚開場講的是什麼？', openOther: '海鷗集體罷工的那一夜', seen: '還記得我們之中有人跟你說過什麼嗎？', ok: '她記得。Session 撐過了當機。', bad: '她把今晚沒發生過的事搞混了。', head: '記得' }, objRecall: '老觀眾在測試她的記憶。選出今晚真的發生過的事',
    late: '冷場', lateBody: '沒有人下判斷，那一刻就過了。', wrong: '判斷錯了', nudge: '想想這個看守員會怎麼做。不會做的就婉拒；特別的時刻就脫稿。',
    chat: '即時留言', air: '直播中', off: '待機', agendaHead: '節目表', slot: '選擇', energy: '現場氣氛', memory: '記憶體', frozen: '當機', frozenBody: '記憶體溢出，角色講到一半停住了。',
    objAgenda: '按下這個角色會選的題目下方的按鈕', objLive: '讀留言，然後按「照腳本」「脫稿」或「婉拒」', objFix: '去右邊那台機器，從方塊裡抽出一個模組', objRack: '放進架子：它在講這個角色，還是今晚這場？', objBack: '回到導播台，節目還在播',
    racks: { persona: { name: '人格', sub: 'never changes mid-show', ok: '每天晚上都成立，所以放這裡。' }, session: { name: 'Session', sub: 'grows as the show runs', ok: '只有今晚成立，所以放這裡。' } },
    mods: [
      { t: '價值觀與偏好', to: 'persona' }, { t: '寫作風格', to: 'persona' }, { t: '不做哪些事', to: 'persona' },
      { t: '到目前為止的留言', to: 'session' }, { t: '腳本念到哪裡', to: 'session' }, { t: '今晚有誰在場', to: 'session' },
    ],
    modHead: '記憶模組', modHint: '放進「人格」架或「Session」架。', modPick: '抽出模組', place: '放進', modWrong: '放在那裡會互相滲漏，很快又滿了。', modNudge: '明天晚上它還成立嗎？成立的就是人格。',
    freezeRadio: ['她當掉了。這是真的發生過的事，開播一個多小時的時候。', '「她是誰」跟「今晚發生什麼」擠在同一塊記憶體裡。把它們拆開。'],
    resume: '恢復直播', resumeBody: '人格和 runtime 分開了。留言再多，也碰不到她是誰。', onair: '直播中',
  },
}

export function createHall(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -11, x1: 11, z0: -13, z1: 8 }
  const H = 8
  kit.room(b, H, [11, 10])
  kit.scene.fog = new THREE.Fog(0x000000, 12, 36)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x161616, 0.26))
  const sparks = new Sparks(kit.scene)

  // --- Stage: four backlit silhouettes and the performer's screen between them ---
  kit.box(20, 0.9, 4.4, 0, 0.45, -10.8, m.mid)
  kit.box(20.2, 0.08, 0.2, 0, 0.92, -8.6, m.bright)
  for (let i = 0; i < 20; i++) kit.box(0.5, 0.75, 0.1, -9.5 + i, 0.4, -8.55, m.dark)
  const lightbox = new THREE.MeshBasicMaterial({ color: 0xd8d8d8, fog: false })
  const dark = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide })
  const cast: { x: number; name: string; kind: 'deer' | 'fox' | 'cat'; grp: THREE.Group }[] = []
  for (const [x, name, kind] of [[-8.6, 'DEARU', 'deer'], [-5.6, 'NAISKURI', 'fox'], [5.6, 'AKUCAT', 'cat'], [8.6, 'AMBER', 'cat']] as const) {
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.4), lightbox); bg.position.set(x, 3.3, -12.6); kit.scene.add(bg)
    kit.box(2.7, 0.14, 0.3, x, 5.55, -12.5, m.dark); kit.box(2.7, 0.14, 0.3, x, 1.05, -12.5, m.dark)
    const grp = new THREE.Group(); grp.position.set(x, 1.1, -12.3); kit.scene.add(grp)
    silhouette(grp, kind)
    kit.sign(name, 'in operation', 2.2).position.set(x, 6.05, -12.4)
    cast.push({ x, name, kind, grp })
  }
  function silhouette(grp: THREE.Group, kind: 'deer' | 'fox' | 'cat') {
    const add = (s: THREE.Shape, z = 0) => { const p = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), dark); p.position.z = z; grp.add(p) }
    const body = new THREE.Shape(); body.moveTo(-0.75, 0); body.quadraticCurveTo(-0.62, 1.5, -0.28, 1.95); body.lineTo(0.28, 1.95); body.quadraticCurveTo(0.62, 1.5, 0.75, 0); add(body)
    const head = new THREE.Shape(); head.absellipse(0, 2.5, 0.56, 0.6, 0, Math.PI * 2, false, 0); add(head, 0.01)
    for (const s of [-1, 1]) {
      const ear = new THREE.Shape()
      if (kind === 'deer') {
        ear.moveTo(s * 0.4, 2.8); ear.quadraticCurveTo(s * 0.95, 3.0, s * 1.0, 2.7); ear.quadraticCurveTo(s * 0.8, 2.55, s * 0.45, 2.6); add(ear, 0.02)
        for (const [x1, y1, x2, y2] of [[0.2, 2.95, 0.42, 3.7], [0.34, 3.4, 0.7, 3.65], [0.28, 3.2, 0.1, 3.5]]) {
          const a = new THREE.Shape(); a.moveTo(s * (x1 - 0.04), y1); a.lineTo(s * (x1 + 0.05), y1); a.lineTo(s * (x2 + 0.02), y2); a.lineTo(s * (x2 - 0.02), y2); add(a, 0.02)
        }
      } else {
        const tip = kind === 'fox' ? 3.75 : 3.45, base = kind === 'fox' ? 0.58 : 0.52
        ear.moveTo(s * 0.08, 3.0); ear.lineTo(s * 0.42, tip); ear.lineTo(s * base, 2.55); add(ear, 0.02)
      }
    }
    const tail = new THREE.Shape()
    if (kind !== 'deer') { const w = kind === 'fox' ? 0.45 : 0.14; tail.moveTo(0.5, 0.2); tail.quadraticCurveTo(1.15, 0.5, 0.95, 1.5); tail.quadraticCurveTo(0.95 - w, 1.1, 0.5, 0.2 + w); add(tail, 0.01) }
  }

  // --- Show state ---
  type Phase = 'agenda' | 'live' | 'frozen' | 'end'
  let phase: Phase = 'agenda'
  let round = 0, n = 0, left = 0, gap = 0, energy = 60, mem = 0.15, racked = 0
  let opts: string[] = []
  let queue: Copy['msgs'] = []
  const results: boolean[] = []
  // The room gets faster as it fills up.
  const span = () => (n < 3 ? 10 : n < FREEZE_AT ? 8 : 6.5) / g.pace
  const asking = () => phase === 'live' && gap <= 0 && !!queue[n]?.opts

  // --- Main screen (performer + chat) and the two side boards ---
  kit.box(7.4, 4.6, 0.3, 0, 4.1, -12.4, m.dark)
  const main = kit.screen(7, 4.2, [840, 504], (x, time) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 840, 504)
    // Performer: a keeper's cap and coat, drawn by the same frozen or live pose.
    const live = phase === 'live' || phase === 'end', sway = live ? Math.sin(time * 1.6) * 6 : 0
    x.save(); x.translate(150 + sway, 0)
    x.fillStyle = '#fff'
    x.beginPath(); x.ellipse(0, 250, 62, 72, 0, 0, 7); x.fill()
    x.beginPath(); x.moveTo(-110, 504); x.quadraticCurveTo(-96, 350, 0, 336); x.quadraticCurveTo(96, 350, 110, 504); x.fill()
    x.fillRect(-72, 172, 144, 34); x.fillRect(-54, 140, 108, 40)
    x.fillStyle = '#000'; x.fillRect(-72, 204, 150, 6); x.fillRect(-28, 240, 9, 16); x.fillRect(18, 240, 9, 16)
    const mouth = phase === 'live' ? 4 + Math.abs(Math.sin(time * 9)) * 14 : 4
    x.fillRect(-14, 286, 28, mouth)
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(0, 380 + i * 34, 6, 0, 7); x.fill() }
    x.restore()
    x.fillStyle = '#fff'; x.fillRect(290, 24, 3, 456); x.textAlign = 'left'
    x.font = `800 40px ${CANVAS_STENCIL}`
    const head = phase === 'agenda' ? c.agendaHead : phase === 'frozen' ? c.frozen : c.chat
    x.fillText(head, 316, 62)
    x.font = `700 22px ${CANVAS_TYPE}`; x.textAlign = 'right'
    if (phase === 'live') x.fillText(`${Math.min(n + 1, SHOW)}/${SHOW}`, 816, 58)
    x.textAlign = 'left'
    const msg = queue[n]
    const text = phase === 'agenda' ? c.agenda[round]?.q ?? '' : phase === 'frozen' ? c.frozenBody : phase === 'live' && gap <= 0 && msg ? msg.t : ''
    x.font = `700 38px ${CANVAS_TYPE}`
    wrapText(x, text, 500).forEach((r, i) => x.fillText(r, 316, 136 + i * 50))
    if (phase === 'live' && gap <= 0) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(316, 440, 500, 30); x.fillRect(316, 440, 500 * Math.max(0, left / span()), 30) }
    if (phase === 'frozen') for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(Math.random() * 280, Math.random() * 504, 90, 5) }
  }, 0.1)
  main.mesh.position.set(0, 4.1, -12.2)

  const sheet = kit.card(3.6, 2.9, 520, (x, W, HH) => paintPanel(x, W, HH, c.sheetHead, c.sheet, 29, true))
  sheet.mesh.position.set(-4.4, 2.75, -5.2); sheet.mesh.rotation.y = 0.6; sheet.mesh.scale.setScalar(0.82)
  kit.box(0.1, 1.8, 0.1, -4.45, 0.8, -5.3, m.metal)
  kit.hitbox(3.6, 3, 1, { label: () => c.sheetHead, peek: () => '', use: () => g.ui.toast(c.sheetHead, c.sheet.replace(/\n/g, ' ')) }).position.set(-4.4, 2.6, -5.2)

  const gauges = kit.screen(3.2, 1.7, [480, 255], (x) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 480, 255); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 4
    ;[[c.energy, energy / 100], [c.memory, mem]].forEach(([k, v], i) => {
      x.font = `700 30px ${CANVAS_TYPE}`; x.fillText(String(k), 20, 46 + i * 118)
      x.strokeRect(20, 62 + i * 118, 440, 40); x.fillRect(20, 62 + i * 118, 440 * Math.min(1, Number(v)), 40)
    })
  }, 0.2)
  // Angled in from the right, mirroring the character sheet, so the stage stays in view.
  gauges.mesh.position.set(4.5, 2.5, -5.0); gauges.mesh.rotation.y = -0.6
  kit.box(0.1, 1.8, 0.1, 4.5, 0.85, -5.1, m.metal)

  // --- Director's desk with three big buttons ---
  kit.box(6.4, 0.9, 1.5, 0, 0.45, -2.2, m.mid, true)
  const slope = kit.box(6.6, 0.1, 1.6, 0, 0.98, -2.2, m.metal); slope.rotation.x = 0.16
  for (let i = 0; i < 26; i++) kit.box(0.07, 0.05, 0.22, -3.0 + i * 0.24, 1.14, -2.72, i % 3 ? m.dark : m.bright)
  const buttons = CUES.map((cue, i) => {
    const x = (i - 1) * 2.1
    const cap = kit.cyl(0.34, 0.38, 0.2, x, 1.08, -1.95, lambert(0xe4e4e4, { emissive: 0x000000 }), 20)
    kit.cyl(0.5, 0.5, 0.1, x, 1.0, -1.95, m.dark, 20)
    const label = kit.card(1.95, 0.62, 520, (q, W, HH) => {
      q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'
      if ((phase === 'agenda' || asking()) && opts[i]) {
        let fs = 33, rows: string[]
        do { fs -= 2; q.font = `700 ${fs}px ${CANVAS_TYPE}`; rows = wrapText(q, opts[i], W - 24) } while (rows.length > 3 && fs > 23)
        rows.forEach((r, k) => q.fillText(r, W / 2, HH / 2 + 11 + (k - (rows.length - 1) / 2) * fs * 1.2))
      } else { q.font = `800 84px ${CANVAS_STENCIL}`; q.fillText(c.cues[cue].name.toUpperCase(), W / 2, HH / 2 + 30) }
    })
    label.mesh.position.set(x, 1.36, -1.35 - 1.05); label.mesh.rotation.x = -0.35
    kit.hitbox(1.9, 1.3, 1.3, {
      label: () => phase === 'agenda' || asking() ? `[${g.verb}] ${c.slot} ${i + 1}` : phase === 'live' ? `[${g.verb}] ${c.cues[cue].name}` : c.off,
      peek: () => phase === 'agenda' || asking() ? opts[i] ?? '' : phase === 'live' && gap <= 0 ? queue[n]?.t ?? '' : '',
      use: () => press(i),
    }).position.set(x, 1.15, -2.0)
    return { cap, label, push: 0 }
  })

  function dealAgenda() { opts = shuffle(c.agenda[round].opts); buttons.forEach((q) => q.label.redraw()) }

  function press(i: number) {
    if (!mission.running) return
    buttons[i].push = 1
    if (phase === 'agenda') {
      const a = c.agenda[round]
      if (opts[i] !== a.opts[0]) { mission.bad(c.wrong, a.bad, c.nudge); return }
      mission.good(c.agendaHead, a.ok)
      round++
      if (round < c.agenda.length) { dealAgenda(); return }
      phase = 'live'; gap = 2.2; buttons.forEach((q) => q.label.redraw())
      return
    }
    if (phase !== 'live' || gap > 0) return
    const msg = queue[n], cue = CUES[i]
    if (msg.opts) {
      const right = opts[i] === msg.opts[0]
      if (right) { energy = Math.min(100, energy + 12); mission.good(c.recall.head, c.recall.ok) } else { energy = Math.max(5, energy - 12); mission.bad(c.wrong, c.recall.bad) }
      next(right)
      return
    }
    if (msg.a === cue) { energy = Math.min(100, energy + 7); mission.good(c.cues[cue].name, c.cues[cue].ok) }
    else { energy = Math.max(5, energy - 10); mission.bad(c.wrong, msg.why, c.nudge) }
    next(msg.a === cue)
  }

  function next(ok: boolean) {
    results.push(ok); n++; gap = 1.5
    buttons.forEach((q) => q.label.redraw())
    if (n === FREEZE_AT) { freeze(); return }
    if (n >= SHOW) { phase = 'end'; mission.finish() }
  }

  function freeze() {
    phase = 'frozen'; mem = 1
    g.fx.noise = 1; g.player.shake = 0.6; g.sfx.bad()
    g.ui.toast(c.frozen, c.frozenBody, 'bad')
    g.ui.say(c.freezeRadio)
  }

  // --- Machine room on the right: the fused block and two racks ---
  const bx = 8.2, bz = 1.4
  kit.box(1.9, 0.5, 1.5, bx, 0.25, bz, m.dark, true)
  kit.box(0.14, 2.3, 1.5, bx + 0.95, 1.3, bz, m.metal)
  const carry = new Carry(g, { head: c.modHead, hint: c.modHint, scale: 0.6 })
  carry.canPick = () => mission.running && phase === 'frozen'
  const mods = shuffle(c.mods).map((mod, i) => {
    const o = kit.box(0.8, 0.42, 0.9, bx - 0.42 + (i % 2) * 0.84, 0.74 + Math.floor(i / 2) * 0.46, bz, lambert(i % 2 ? 0xd0d0d0 : 0xa8a8a8))
    const face = kit.card(0.78, 0.36, 320, (x, W, HH) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, HH); x.fillStyle = '#fff'; x.textAlign = 'center'
      x.font = `700 32px ${CANVAS_TYPE}`
      const rows = wrapText(x, mod.t, W - 16); rows.forEach((r, k) => x.fillText(r, W / 2, HH / 2 + 10 + (k - (rows.length - 1) / 2) * 36))
    }, o)
    face.mesh.position.set(-0.405, 0, 0); face.mesh.rotation.y = -Math.PI / 2; face.mesh.position.x = 0; face.mesh.position.z = 0.455; face.mesh.rotation.y = 0
    const it = carry.add(mod.t, o, mod.t, [0.82, 0.44, 1.1], c.modPick)
    return { ...mod, it }
  })
  const slots = { persona: 0, session: 0 }
  for (const [key, z] of [['persona', -2.6], ['session', 5.2]] as const) {
    const r = c.racks[key]
    kit.box(1.2, 2.5, 2.2, 10.2, 1.25, z, m.dark, true)
    for (let i = 0; i < 3; i++) kit.box(1.24, 0.05, 2.0, 10.18, 0.55 + i * 0.62, z, m.metal)
    const s = kit.sign(r.name, r.sub, 2.4); s.position.set(9.5, 3.1, z); s.rotation.y = -Math.PI / 2
    kit.hitbox(1.6, 2.8, 2.4, {
      label: () => carry.held ? `[${g.verb}] ${c.place}: ${r.name}` : r.name,
      use: () => rackIn(key),
    }).position.set(9.9, 1.4, z)
    function rackIn(to: 'persona' | 'session') {
        if (!carry.held) { g.ui.toast(r.name, r.ok); return }
        const mod = mods.find((q) => q.it === carry.held)
        if (!mod) return
        if (mod.to !== to) { mission.bad(mod.t, c.modWrong, c.modNudge); return }
        carry.put(new THREE.Vector3(9.75, 0.82 + slots[to]++ * 0.62, z), new THREE.Euler(0, -Math.PI / 2, 0), 0.95)
        mission.good(mod.t, r.ok)
        mem -= 0.14
        if (++racked === mods.length) {
          phase = 'live'; gap = 3.5; mem = 0.12
          g.ui.toast(c.resume, c.resumeBody); sparks.burst(new THREE.Vector3(bx, 1.5, bz), 60, 4)
        }
    }
    kit.throws.push({ pos: new THREE.Vector3(9.7, 1.6, z), name: () => carry.held ? r.name : null, use: () => rackIn(key) })
  }
  const guide = marker(kit.scene)

  // --- Lights, rigging, tally lamp ---
  const keys = [-7, 0, 7].map((x) => kit.spot({ x: x * 0.8, y: 7.6, z: -4.5 }, { x, y: 1.2, z: -11 }, 40, 0.42))
  kit.spot({ x: 0, y: 7.4, z: 1.5 }, { x: 0, y: 0.8, z: -1.6 }, 20, 0.5)
  const fixLight = kit.spot({ x: 6, y: 7.2, z: 2 }, { x: 8.8, y: 0.8, z: 1.4 }, 8, 0.75)
  kit.box(21, 0.2, 0.2, 0, 7.5, -4.5, m.metal); kit.box(21, 0.2, 0.2, 0, 7.5, 1.5, m.metal)
  for (let i = 0; i < 9; i++) kit.cyl(0.16, 0.26, 0.45, -9 + i * 2.25, 7.15, -4.5, m.dark, 10).rotation.x = -0.5
  kit.beam(new THREE.Vector3(-5.6, 7.3, -4.5), new THREE.Vector3(-7, 0.9, -11), 1.7, 0.05)
  kit.beam(new THREE.Vector3(5.6, 7.3, -4.5), new THREE.Vector3(7, 0.9, -11), 1.7, 0.05)
  for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) kit.box(0.7, 0.9, 0.6, -9.6 + k * 0.95, 0.45, 2.6 + i * 1.5, m.dark)
  kit.collide(-6.75, 4.1, 6.6, 3.8)
  const tally = kit.sign(c.onair, 'the hall is live', 2.6); tally.position.set(0, 7.0, -12.1)
  const dust = kit.dust({ x0: -9, x1: 9, y0: 1, y1: 7, z0: -11, z1: 4 }, 110)
  exitLift(g, 2, 7.9, Math.PI)
  fieldNotes(g, 'l2', [[-9.8, -6.6], [9.8, -6.8], [-9.6, 7.0]])
  kit.shadowsOn()

  const mission = new Mission(g, 'l2', c.mission, {
    begin: () => {
      const take = (a: Cue, k: number) => shuffle(c.msgs.filter((q) => q.a === a)).slice(0, k)
      // Six before the crash, four after: two ordinary, two that ask about tonight.
      const offs = shuffle(c.msgs.filter((q) => q.a === 'off')), calls = shuffle([...take('script', 2), ...take('no', 2)])
      const after = shuffle([...take('no', 4), ...take('script', 4)].filter((q) => !calls.includes(q))).slice(0, 2)
      queue = [
        ...shuffle([...calls, offs[0], offs[1]]),
        after[0], { t: c.recall.open, a: 'script', why: '', opts: [c.agenda[0].opts[0], c.agenda[1].opts[0], c.recall.openOther] },
        after[1], { t: c.recall.seen, a: 'script', why: '', opts: [offs[1].t, offs[2].t, offs[3].t] },
      ]
      dealAgenda()
    },
    step: () => phase === 'agenda' ? 0 : phase === 'frozen' ? 2 : n >= FREEZE_AT ? 3 : 1,
    clear: () => { carry.giveBack(); if (phase === 'live') phase = 'end' },
    achs: ['onair'],
    stats: () => [[`${results.filter(Boolean).length}/${SHOW}`, c.chat], [`${Math.round(energy)}%`, c.energy]],
    cleared: () => { if (mission.miss === 0) g.unlock('onair') },
  })

  return {
    id: 'l2', title: t.floors.l2, music: 'hall', bounds: { x0: -10.6, x1: 10.6, z0: -8.2, z1: 7.6 }, spawn: [0, 2.4, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    get answers() { const q = queue[n]; return { now: phase !== 'live' || gap > 0 || !q ? '' : q.opts ? String(opts.indexOf(q.opts[0])) : String(CUES.indexOf(q.a)) } },
    key(code) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code); if (i >= 0 && Math.hypot(g.player.pos.x, g.player.pos.z) < 3.5) press(i) },
    objective() {
      if (!mission.running) return t.doneObj
      if (phase === 'agenda') return c.objAgenda
      if (phase === 'frozen') return carry.held ? c.objRack : c.objFix
      return Math.hypot(g.player.pos.x, g.player.pos.z) > 4.5 ? c.objBack : asking() ? c.objRecall : c.objLive
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        mission.hud([[c.energy, `${Math.round(energy)}%`]], phase === 'frozen' ? mods.map((_, i) => i < racked ? true : undefined) : Array.from({ length: SHOW }, (_, i) => results[i]))
        if (phase === 'live') {
          if (racked === 0) mem = Math.min(0.96, 0.15 + n * 0.14); else mem = Math.min(0.5, mem + dt * 0.004)
          if (gap > 0) { gap -= dt; if (gap <= 0) { left = span(); g.sfx.ui(); const o = queue[n]?.opts; if (o) { opts = shuffle(o); buttons.forEach((q) => q.label.redraw()) } } }
          else {
            left -= dt
            if (left <= 0) { energy = Math.max(5, energy - 8); mission.bad(c.late, c.lateBody, c.nudge); next(false) }
          }
        }
      }
      carry.update(dt)
      main.update(dt, time); gauges.update(dt, time)
      for (const q of buttons) { q.push = Math.max(0, q.push - dt * 4); q.cap.position.y = 1.08 - q.push * 0.09; (q.cap.material as THREE.MeshLambertMaterial).emissive.setScalar(q.push * 0.8) }
      tally.visible = phase === 'live' && (g.reduceMotion || Math.sin(time * 5) > -0.6)
      const on = phase === 'frozen' ? 6 : 40
      keys.forEach((l) => { l.intensity += (on - l.intensity) * Math.min(1, dt * 4) })
      fixLight.intensity += ((phase === 'frozen' ? 55 : 10) - fixLight.intensity) * Math.min(1, dt * 3)
      if (!g.reduceMotion) cast.forEach((q, i) => { q.grp.position.y = 1.1 + Math.abs(Math.sin(time * 1.7 + i * 1.3)) * 0.05; q.grp.rotation.z = Math.sin(time * 1.1 + i) * 0.02 })
      guide.visible = mission.running && phase === 'frozen' && !carry.held
      guide.position.set(bx, 2.9 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), bz); guide.rotation.y += dt * 2
      sparks.update(dt); dust(dt, time)
    },
  }
}
