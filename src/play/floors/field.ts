import * as THREE from 'three'
import { CANVAS_STENCIL, Sparks, lambert, marker, paintPanel, wrapText, type Bounds } from '../engine/kit'
import { Carry } from '../engine/carry'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import type { Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, shuffle, fieldNotes } from './common'

// L5 · The Field — Forward Deployed Engineer, now. A customer's yard at night,
// with machines that already run and must not be replaced.
// talk to the people → add two modules on top → switch off the lab light
// (boss: the demo illusion; diagnose six symptoms) → walk the real flow →
// hand over the manual and leave. The site is invented; the method is not.

type Step = 'talk' | 'install' | 'switch' | 'diagnose' | 'walk' | 'manual' | 'leave' | 'end'
type Bin = 'model' | 'deploy'

interface Copy {
  mission: MissionCopy
  people: { who: string; says: string; opts: string[]; again: string }[]
  talk: string; ask: string; noted: string; notedBody: string; misread: string; misreadBody: string; criteria: string; criteriaSub: string; todo: string
  mods: { id: string; name: string; text: string }[]
  slots: { id: string; name: string; sub: string; ok: string }[]
  replace: string; replacePeek: string; replaceWhy: string; modHead: string; modHint: string; modPick: string; put: string; wrongSlot: string; wrongSlotBody: string; modNudge: string
  breaker: string; breakerPeek: string; breakerEarly: string
  dark: string; darkBody: string; darkRadio: string[]
  tickets: { t: string; to: Bin; why: string }[]; ticketHead: string; ticketHint: string; ticketPick: string
  bins: Record<Bin, { name: string; sub: string; ok: string }>; wrongBin: string; binNudge: string; steady: string; steadyBody: string
  walk: string[]; walkOk: string; walkDone: string; walkDoneBody: string
  manual: string; manualText: string; manualHint: string; manualPick: string; give: string; gave: string; gaveBody: string; gate: string
  objs: Record<Exclude<Step, 'end'>, string>; objCarryMod: string; objCarryTicket: string; objCarryManual: string
}

const COPY: Record<Lang, Copy> = {
  en: {
    mission: {
      rows: [
        ['Work', 'Forward Deployed Engineer at MorphusAI'],
        ['When', '2026 to present'],
        ['My role', 'Work with frontline users to define needs, workflows and production acceptance, then make the deployment work'],
        ['The rule', 'These machines already run. Add to them. Do not replace them.'],
        ['The place', 'Invented for this floor. The steps are the ones I really use.'],
      ],
      start: ['Last floor. Nobody here cares that the demo worked.', 'Start with the people, not the machine. Ask what hurts.'],
      end: 'It is still running, and neither of us is in the room. Good work.',
      real: 'In the job',
      map: [
        ['Asked each person first, and wrote acceptance criteria.', 'Frontline discovery: define needs, workflows and production acceptance with the people who will use it.'],
        ['Added an expert core and a memory layer on top of the running machine.', 'Deploying the SHIKI Expert Core and the argsmem governed-memory layer into the agent runtimes teams already run.'],
        ['Sorted each symptom before touching anything.', 'Separate model limits from deployment mistakes. Triage to a named root cause before rebuilding anything.'],
        ['Walked the flow, handed over the manual, and left.', 'Evidence-based verification on the real user flow, and a transferable operating path: handoff is part of the deliverable.'],
      ],
      file: 'From "the demo works" to production',
      body: 'I adapt SHIKI, memory, models, APIs, tools and content on top of the existing platform, walk the real user flow, resolve deployment issues, and leave behind an operating path someone else can run.',
      href: '/en/how-i-work/',
      more: [],
    },
    people: [
      { who: 'Night shift', says: 'When I clock in, nobody can tell me what the day shift changed. I find out when something goes wrong.', opts: ['On any shift, asking "what changed?" returns the current answer', 'Build a dashboard with every number on it', 'Replace the shift log with a new system'], again: 'Just tell me what changed before I start. That is all.' },
      { who: 'Planner', says: 'The answers are fine. They are just not how our most experienced colleague would decide.', opts: ['Judgement calls follow how their own expert decides', 'Switch to the biggest model available', 'Make every answer longer'], again: 'Longer is not better. It should decide the way she does.' },
      { who: 'Site lead', says: 'You will leave one day. If it stops on a Sunday, what do we do?', opts: ['They can run it and recover it from the written steps alone', 'The engineer stays on call forever', 'Nobody is allowed to touch it'], again: 'I need to be able to do it without calling you.' },
    ],
    talk: 'Talk to', ask: 'What would count as done for them?', noted: 'Criterion written down', notedBody: 'It is on the acceptance board.', misread: 'That is not what they said', misreadBody: 'You answered with a solution. Listen again for the need.', criteria: 'Acceptance', criteriaSub: 'written with the people who use it', todo: 'ask them first',
    mods: [
      { id: 'core', name: 'Expert core', text: 'SHIKI Expert Core: judgement built from a domain expert and their finished work.' },
      { id: 'mem', name: 'Governed memory', text: 'argsmem: a memory layer that persists across tools and sessions, with rules on what may be used.' },
      { id: 'new', name: 'Brand new runtime', text: 'A complete replacement for everything they already use.' },
    ],
    slots: [
      { id: 'core', name: 'Judgement', sub: 'how it decides', ok: 'It now decides the way their own expert would.' },
      { id: 'mem', name: 'Memory', sub: 'what it knows', ok: 'What day shift changed is there when night shift asks.' },
    ],
    replace: 'Replace the machine', replacePeek: 'Rip it out and start over', replaceWhy: 'It works, and people rely on it. Add a layer on top and leave their models, tools and runtime alone.', modHead: 'Module', modHint: 'Add it to the running cabinet, in the slot it belongs to.', modPick: 'Take', put: 'Add to', wrongSlot: 'Wrong slot', wrongSlotBody: 'Knowing things and judging things are two different layers.', modNudge: 'The expert core is about deciding. The memory layer is about knowing.',
    breaker: 'Lab light: switch off', breakerPeek: 'Everything looks good in this light', breakerEarly: 'Not yet. First give it something that could survive the dark.',
    dark: 'Field conditions', darkBody: 'The lab light is off, and the demo started to flicker.', darkRadio: ['This is the part nobody sees in a demo.', 'Six symptoms. Do not rebuild anything. First say which are model limits, and which are our own deployment mistakes.'],
    tickets: [
      { t: 'No replies since midnight. The plugin\'s sign-in had expired.', to: 'deploy', why: 'An expired sign-in is ours to renew.' },
      { t: 'It answered in a completely different style. It was pointed at the wrong provider.', to: 'deploy', why: 'A wrong provider setting is ours to fix.' },
      { t: 'Two tools tried to write the same record at once.', to: 'deploy', why: 'Colliding tool calls are a configuration problem.' },
      { t: 'Ask it ten times and the wording is a little different each time.', to: 'model', why: 'That is how the model works. Design around it.' },
      { t: 'It cannot make out a photo that our own staff cannot read either.', to: 'model', why: 'The information is not in the picture.' },
      { t: 'It sounds just as sure when it is guessing.', to: 'model', why: 'A known limit. That is why answers need evidence attached.' },
    ],
    ticketHead: 'Symptom', ticketHint: 'Model limit, or deployment mistake?', ticketPick: 'Take report',
    bins: { model: { name: 'Model limit', sub: 'design around it', ok: 'Known limit. Put a check around it.' }, deploy: { name: 'Our mistake', sub: 'fix the deployment', ok: 'Found and fixed. The light steadied.' } },
    wrongBin: 'Misdiagnosed', binNudge: 'Could we fix it tonight by changing a setting? Then it is ours.', steady: 'It holds', steadyBody: 'No lab light, no flicker.',
    walk: ['Clock in', 'Ask what changed', 'Get a judgement', 'Close the shift'], walkOk: 'Works for a real person', walkDone: 'Accepted', walkDoneBody: 'You walked the whole flow the way they will.',
    manual: 'Runbook', manualText: 'Runbook: how to start it, how to check it, what to do when it stops.', manualHint: 'Give it to the person who has to run this without you.', manualPick: 'Take the runbook', give: 'Hand over to', gave: 'Handed over', gaveBody: 'They restarted it from the page, without asking you anything.', gate: 'The way out',
    objs: {
      talk: 'Talk to the three people in the yard', install: 'Take a module from the crate and add it to the running cabinet', switch: 'Switch off the lab light at the breaker', diagnose: 'Take the next symptom report from the printer',
      walk: 'Walk the real flow: step into the next marked ring', manual: 'Take the runbook from the table', leave: 'Leave through the gate',
    },
    objCarryMod: 'Add it to the slot where it belongs', objCarryTicket: 'Is it a model limit, or our own mistake?', objCarryManual: 'Give the runbook to the site lead',
  },
  'zh-tw': {
    mission: {
      rows: [
        ['工作', 'MorphusAI Forward Deployed Engineer'],
        ['時間', '2026 年到現在'],
        ['我的角色', '跟第一線使用者一起定義需求、流程和上線驗收，再把部署做到真的能用'],
        ['規則', '這裡的機器本來就在運轉。往上加，不要換掉。'],
        ['這個現場', '為了這一層虛構的，步驟是我真的在用的。'],
      ],
      start: ['最後一層了。這裡沒有人在乎 demo 跑不跑得動。', '先找人，不要先找機器。問問哪裡痛。'],
      end: '它還在跑，而我們兩個都不在現場。做得好。',
      real: '在工作裡',
      map: [
        ['先問每個人，再寫下驗收標準。', '前線需求探索：跟真正會用的人一起定義需求、流程和上線驗收。'],
        ['在運轉中的機器上，加一層專家判斷和一層記憶。', '把 SHIKI Expert Core 與 argsmem 受治理記憶層，部署進團隊本來就在用的 agent runtime。'],
        ['動手之前，先把每個症狀分類。', '先分清楚是模型極限還是部署錯誤。先診斷到有名字的根因，再決定要不要重做。'],
        ['走完流程、交出手冊，然後離開。', '在真實使用流程上做證據驗證，並留下別人能接手的運作方式：交接是交付的一部分。'],
      ],
      file: '從「demo 能跑」到 production',
      body: '我在既有平台上調整 SHIKI、記憶、模型、API、工具和內容，走過真實使用流程，解決部署問題，留下別人也能接手運作的方式。',
      href: '/zh-tw/how-i-work/',
      more: [],
    },
    people: [
      { who: '夜班人員', says: '我上班的時候，沒人能告訴我日班改了什麼。都是出事了才知道。', opts: ['任何一班問「改了什麼」，都能拿到現在的答案', '做一個把所有數字放上去的儀表板', '把交班紀錄整套換成新系統'], again: '開工前告訴我改了什麼，就這樣而已。' },
      { who: '排程人員', says: '答案都還可以，只是跟我們最資深的同事會做的決定不一樣。', opts: ['需要判斷的事，照他們自己的專家會怎麼決定', '換成最大的模型', '讓每個答案都更長'], again: '長不等於好。要像她那樣下決定。' },
      { who: '現場主管', says: '你總有一天會走。如果它禮拜天停了，我們怎麼辦？', opts: ['他們照著文件，就能自己運作、自己恢復', '工程師永遠待命', '規定誰都不准碰'], again: '我要能不打給你，也做得到。' },
    ],
    talk: '找他聊：', ask: '對他來說，怎樣才算做完？', noted: '驗收標準已記下', notedBody: '寫上驗收板了。', misread: '他不是這個意思', misreadBody: '你直接給了解法。再聽一次，他要的是什麼。', criteria: '驗收標準', criteriaSub: 'written with the people who use it', todo: '先去問他',
    mods: [
      { id: 'core', name: '專家核心', text: 'SHIKI Expert Core：從領域專家和他完成的作品，建立出來的判斷力。' },
      { id: 'mem', name: '受治理的記憶', text: 'argsmem：跨工具、跨 session 都接得起來的記憶層，什麼能用有規則管著。' },
      { id: 'new', name: '全新的 runtime', text: '把他們現在用的東西，全部換掉。' },
    ],
    slots: [
      { id: 'core', name: '判斷', sub: 'how it decides', ok: '現在它會照他們專家的方式下決定。' },
      { id: 'mem', name: '記憶', sub: 'what it knows', ok: '夜班一問，日班改了什麼就在那裡。' },
    ],
    replace: '把機器換掉', replacePeek: '拆掉重來', replaceWhy: '它會動，而且大家都靠它。在上面加一層就好，不要動他們的模型、工具和 runtime。', modHead: '模組', modHint: '加到運轉中的機櫃上，放進對的插槽。', modPick: '拿取', put: '加到', wrongSlot: '插槽不對', wrongSlotBody: '「知道」和「判斷」是兩層不同的東西。', modNudge: '專家核心管的是怎麼決定，記憶層管的是知道什麼。',
    breaker: '關掉實驗室燈', breakerPeek: '在這盞燈下，什麼都很好看', breakerEarly: '還不行。先給它能在黑暗裡撐住的東西。',
    dark: '現場條件', darkBody: '實驗室燈關了，demo 開始閃爍。', darkRadio: ['這一段，demo 的時候誰都看不到。', '六個症狀。什麼都先別重做，先講清楚哪些是模型極限，哪些是我們自己的部署錯誤。'],
    tickets: [
      { t: '半夜之後都沒回應。外掛的登入過期了。', to: 'deploy', why: '登入過期，是我們該更新的。' },
      { t: '回答的風格整個不一樣。原來接到錯的服務商。', to: 'deploy', why: '服務商設定錯，是我們要修的。' },
      { t: '兩個工具同時去改同一筆紀錄。', to: 'deploy', why: '工具呼叫互撞，是設定問題。' },
      { t: '同一題問十次，每次用字都有點不同。', to: 'model', why: '模型就是這樣運作，設計時要繞著它走。' },
      { t: '照片連我們自己人都看不懂，它也認不出來。', to: 'model', why: '那張圖裡根本沒有那個資訊。' },
      { t: '它在猜的時候，語氣也一樣肯定。', to: 'model', why: '這是已知的極限，所以答案要附證據。' },
    ],
    ticketHead: '症狀', ticketHint: '是模型極限，還是部署錯誤？', ticketPick: '拿取回報單',
    bins: { model: { name: '模型極限', sub: 'design around it', ok: '已知的極限，旁邊加一道檢查。' }, deploy: { name: '部署錯誤', sub: 'fix the deployment', ok: '找到、修好，燈光穩了一點。' } },
    wrongBin: '診斷錯了', binNudge: '今晚改個設定就能修好嗎？可以的話，就是我們的問題。', steady: '撐住了', steadyBody: '沒有實驗室燈，也不閃了。',
    walk: ['上工', '問改了什麼', '請它判斷', '交班'], walkOk: '真人走得通', walkDone: '驗收通過', walkDoneBody: '你照他們的方式，把整條流程走了一遍。',
    manual: '操作手冊', manualText: '操作手冊：怎麼啟動、怎麼檢查、停了該怎麼辦。', manualHint: '交給沒有你也得把它顧好的那個人。', manualPick: '拿起操作手冊', give: '交給', gave: '交接完成', gaveBody: '他照著手冊自己重啟了一次，什麼都沒問你。', gate: '出口',
    objs: {
      talk: '去跟場內的三個人聊聊', install: '從木箱拿一個模組，加到運轉中的機櫃上', switch: '到配電盤關掉實驗室燈', diagnose: '從印表機拿下一張症狀回報單',
      walk: '走一遍真實流程：走進下一個標示的圓圈', manual: '拿起桌上的操作手冊', leave: '從大門離開',
    },
    objCarryMod: '放進它該去的插槽', objCarryTicket: '這是模型極限，還是我們自己的錯？', objCarryManual: '把操作手冊交給現場主管',
  },
}

export function createField(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -13, x1: 13, z0: -12, z1: 11 }
  kit.room(b, 2.4, [13, 12], { openTop: true, openFront: true })
  kit.scene.fog = new THREE.Fog(0x000000, 14, 44)
  const sparks = new Sparks(kit.scene)

  // --- Night: stars, moon, a skyline of sheds and pylons beyond the wall ---
  const stars = new Float32Array(320 * 3)
  for (let i = 0; i < 320; i++) { const a = Math.random() * 6.3, e = 0.08 + Math.random() * 1.3; stars.set([Math.cos(a) * Math.cos(e) * 55, Math.sin(e) * 55, Math.sin(a) * Math.cos(e) * 55], i * 3) }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(stars, 3))
  kit.scene.add(new THREE.Points(sgeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })))
  const hemi = new THREE.HemisphereLight(0xffffff, 0x1c1c1c, 0.3); kit.scene.add(hemi)
  const moon = new THREE.DirectionalLight(0xffffff, 0.7); moon.position.set(14, 20, -14); moon.target.position.set(0, 0, 0); moon.castShadow = true
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.001
  Object.assign(moon.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 }); kit.scene.add(moon, moon.target)
  for (const [x, z, w, hh] of [[-18, -18, 9, 6], [-6, -22, 7, 8], [8, -20, 12, 5], [20, -14, 6, 9], [-21, -2, 5, 5], [21, 4, 5, 6]] as const) {
    kit.box(w, hh, 5, x, hh / 2, z, m.dark)
    for (let i = 0; i < 4; i++) kit.box(0.5, 0.4, 0.1, x - w / 3 + i * w / 4.5, hh * 0.6, z + 2.55, i % 3 ? m.off : m.bright)
  }
  for (const x of [-15, 15]) { for (const y of [9, 10.5]) kit.box(5, 0.12, 0.12, x, y, -16, m.metal); kit.box(0.25, 12, 0.25, x, 6, -16, m.metal) }
  kit.cable(new THREE.Vector3(-15, 10.5, -16), new THREE.Vector3(15, 10.5, -16), 2.2, 0.04, m.metal)
  // Gate (front) with the lift beside it, for anyone who wants out early.
  for (const [x, w] of [[-8.2, 9.6], [8.2, 9.6]]) kit.box(w, 2.4, 0.4, x, 1.2, 11.2, m.wall, true)
  for (const s of [-1, 1]) kit.box(0.5, 3.4, 0.6, s * 3.2, 1.7, 11.2, m.metal)
  kit.box(6.9, 0.35, 0.5, 0, 3.5, 11.2, m.metal)
  const leaves = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 2.95, 0, 11.2); kit.scene.add(l); for (let i = 0; i < 9; i++) kit.box(0.07, 2.6, 0.07, -s * (0.2 + i * 0.33), 1.3, 0, m.metal, false, l); for (const y of [0.3, 2.4]) kit.box(2.9, 0.09, 0.09, -s * 1.5, y, 0, m.metal, false, l); return l })
  const gateWall = { x0: -3.2, x1: 3.2, z0: 11, z1: 11.4 }; kit.colliders.push(gateWall)
  const gateSign = kit.sign(c.gate, 'handoff is part of the deliverable', 3.2); gateSign.position.set(0, 4.3, 11.1); gateSign.rotation.y = Math.PI
  exitLift(g, -8, 10.8, Math.PI)

  // --- The shed with their machines, already running ---
  kit.box(17, 0.3, 6, 0, 4.6, -9, m.mid).rotation.x = 0.08
  for (const x of [-8.2, -2.8, 2.8, 8.2]) kit.box(0.3, 4.6, 0.3, x, 2.3, -6.3, m.metal, true)
  const rollers: THREE.Mesh[] = []
  kit.box(6, 0.8, 1.2, -5, 0.4, -9.6, m.dark, true)
  for (let i = 0; i < 12; i++) { const r = kit.cyl(0.13, 0.13, 1.1, -7.7 + i * 0.5, 0.9, -9.6, m.metal, 8); r.rotation.x = Math.PI / 2; rollers.push(r) }
  const boxes = [0, 1, 2].map((i) => kit.box(0.7, 0.55, 0.7, -7.5 + i * 2, 1.32, -9.6, lambert(0xc2c2c2)))
  kit.box(1.4, 2.0, 1.2, -8.9, 1, -9.6, m.mid, true)
  const wheel = kit.cyl(0.8, 0.8, 0.2, 7.2, 1.6, -9.4, m.metal, 12); wheel.rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) kit.box(1.5, 0.12, 0.24, 0, 0, 0, m.dark, false, wheel).rotation.y = i * Math.PI / 3
  kit.box(2.6, 1.1, 1.4, 7.2, 0.55, -9.8, m.dark, true)

  // --- Their cabinet: two free slots on top, and a lever nobody should pull ---
  const cabX = 2.2, cabZ = -9.4
  kit.box(3.4, 2.1, 1.1, cabX, 1.05, cabZ, lambert(0xa4a4a4), true)
  const demo = kit.screen(2.2, 0.9, [440, 180], (q, time) => {
    const bad = step === 'diagnose' && Math.random() < 0.55 * (1 - sorted / c.tickets.length)
    q.fillStyle = '#000'; q.fillRect(0, 0, 440, 180); q.fillStyle = '#fff'; q.textAlign = 'left'; q.font = `800 66px ${CANVAS_STENCIL}`
    if (!bad) { q.fillText('RUNNING', 20, 72); for (let i = 0; i < 22; i++) q.fillRect(20 + i * 18, 150 - Math.abs(Math.sin(time * 2 + i * 0.6)) * 46, 10, 50) } else for (let i = 0; i < 26; i++) q.fillRect(Math.random() * 440, Math.random() * 180, 70, 6)
  }, 0.12)
  demo.mesh.position.set(cabX, 1.35, cabZ + 0.57)
  const carry = new Carry(g, { head: c.modHead, hint: c.modHint, scale: 0.5 })
  carry.canPick = (it) => mission.running && (it.id === 'manual' ? step === 'manual' : it.id.startsWith('tk') ? step === 'diagnose' : step === 'install')
  carry.onPick = (it) => {
    if (it.id.startsWith('tk')) g.ui.hand(it.text, c.ticketHead, c.ticketHint)
    if (it.id === 'manual') g.ui.hand(it.text, c.manual, c.manualHint)
  }
  let installed = 0
  c.slots.forEach((s, i) => {
    const x = cabX - 0.8 + i * 1.6
    kit.box(1.4, 0.1, 1.0, x, 2.15, cabZ, m.dark)
    const card = kit.card(1.4, 0.5, 340, (q, W, HH) => { q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'; q.font = `800 70px ${CANVAS_STENCIL}`; q.fillText(s.name.toUpperCase(), W / 2, 84, W - 20) })
    card.mesh.position.set(x, 1.98 + 1.5, cabZ)
    kit.box(0.05, 1.1, 0.05, x - 0.6, 2.7, cabZ - 0.05, m.metal); kit.box(0.05, 1.1, 0.05, x + 0.6, 2.7, cabZ - 0.05, m.metal)
    kit.hitbox(1.5, 2.2, 1.6, {
      label: () => carry.held ? `[${g.verb}] ${c.put}: ${s.name}` : s.name, peek: () => s.sub,
      use: () => {
        const it = carry.held
        if (!it || step !== 'install') return
        if (it.id !== s.id) { mission.bad(it.id === 'new' ? c.replace : c.wrongSlot, it.id === 'new' ? c.replaceWhy : c.wrongSlotBody, c.modNudge); if (it.id === 'new') carry.giveBack(); return }
        carry.put(new THREE.Vector3(x, 2.55, cabZ), new THREE.Euler(), 1)
        mission.good(s.name, s.ok)
        if (++installed === c.slots.length) step = 'switch'
      },
    }).position.set(x, 2.6, cabZ + 0.4)
  })
  kit.box(0.14, 0.9, 0.14, cabX + 2.15, 1.3, cabZ + 0.5, m.metal).rotation.z = 0.4
  kit.box(0.6, 0.8, 0.4, cabX + 2.1, 0.6, cabZ + 0.4, m.dark)
  kit.hitbox(0.9, 1.9, 0.9, { label: () => `[${g.verb}] ${c.replace}`, peek: () => c.replacePeek, use: () => { if (mission.running) mission.bad(c.replace, c.replaceWhy, c.modNudge) } }).position.set(cabX + 2.15, 1.1, cabZ + 0.6)

  // --- Crate with the modules ---
  kit.box(3.6, 0.7, 1.3, 6.8, 0.35, 2.2, m.mid, true)
  for (let i = 0; i < 6; i++) kit.box(0.5, 0.72, 0.04, 5.3 + i * 0.6, 0.36, 2.87, m.metal)
  shuffle(c.mods).forEach((mod, i) => {
    const o = kit.box(0.85, 0.75, 0.75, 5.7 + i * 1.12, 1.1, 2.2, lambert(mod.id === 'new' ? 0x777777 : 0xdcdcdc))
    const face = kit.card(0.82, 0.5, 300, (q, W, HH) => {
      q.fillStyle = '#000'; q.fillRect(0, 0, W, HH); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `800 48px ${CANVAS_STENCIL}`
      const rows = wrapText(q, mod.name.toUpperCase(), W - 20); rows.forEach((r, k) => q.fillText(r, W / 2, HH / 2 + 17 + (k - (rows.length - 1) / 2) * 50))
    }, o)
    face.mesh.position.set(0, 0, 0.385)
    carry.add(mod.id, o, mod.text, [0.95, 1.1, 1.1], `${c.modPick} · ${mod.name}`)
  })

  // --- The people ---
  let step: Step = 'talk'
  let sorted = 0, walked = 0
  const told = [false, false, false]
  const spots = [[-6.2, 1.6, 0.6], [-0.8, -2.4, 0], [5.4, -2.2, -0.5]] as const
  const folk = spots.map(([x, z, yaw], i) => {
    const p = kit.person(x, z, yaw)
    kit.hitbox(1.2, 2.2, 1.2, {
      label: () => carry.held?.id === 'manual' ? `[${g.verb}] ${c.give}: ${c.people[i].who}` : `[${g.verb}] ${c.talk} ${c.people[i].who}`,
      use: () => {
        if (!mission.running) { g.ui.toast(c.people[i].who, c.people[i].says); return }
        if (carry.held?.id === 'manual') {
          if (i !== 2) { mission.bad(c.people[i].who, c.manualHint, c.objCarryManual); return }
          carry.put(new THREE.Vector3(spots[2][0] + 0.1, 1.15, spots[2][1] + 0.42), new THREE.Euler(-0.9, 0, 0), 0.8)
          step = 'leave'; mission.good(c.gave, c.gaveBody); return
        }
        if (told[i]) { g.ui.toast(c.people[i].who, c.people[i].again); return }
        interview(i)
      },
    }, p).position.y = 1.1
    return { p, yaw, x, z }
  })

  function interview(i: number) {
    const q = c.people[i]
    g.showSheet((root) => {
      const list = h('div', { class: 'actions', style: 'flex-direction:column;align-items:stretch' })
      for (const o of shuffle(q.opts)) {
        const btn = button(o, () => {
          if (o !== q.opts[0]) { mission.bad(c.misread, q.again); btn.setAttribute('aria-disabled', 'true'); said.textContent = '“' + q.again + '”'; return }
          told[i] = true; board.redraw(); g.resume()
          mission.good(c.noted, c.notedBody)
          if (told.every(Boolean)) step = 'install'
        })
        btn.className = 'choice'
        list.append(btn)
      }
      const said = h('p', { class: 'lede' }, '“' + q.says + '”')
      root.append(h('span', { class: 'label' }, q.who), said, h('h3', {}, c.ask), list)
    })
  }

  const board = kit.card(4.4, 2.8, 700, (q, W, HH) => paintPanel(q, W, HH, c.criteria, c.people.map((p, i) => `${told[i] ? '[x]' : '[ ]'} ${told[i] ? p.opts[0] : `${p.who}: ${c.todo}`}`).join('\n'), 33, true))
  board.mesh.position.set(-9.4, 2.4, -4.4); board.mesh.rotation.y = 0.7
  for (const s of [-1, 1]) kit.box(0.12, 3.8, 0.12, -9.45 + s * 1.5, 1.9, -4.5 - s * 1.25, m.metal)

  // --- Lab light rig and its breaker ---
  const rig = [-5, 0, 5].map((x) => {
    const l = kit.spot({ x, y: 8.5, z: 3 }, { x: x * 0.9, y: 0, z: -5 }, 34, 0.75, x === 0, 26)
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.5, 14), m.bright); head.position.set(x, 8.5, 3); kit.scene.add(head)
    return { l, head }
  })
  kit.box(13, 0.2, 0.2, 0, 8.9, 3, m.metal); for (const s of [-1, 1]) kit.box(0.2, 8.9, 0.2, s * 6.4, 4.45, 3, m.metal, true)
  kit.sign('LAB LIGHT', 'everything works in here', 3).position.set(0, 9.6, 3)
  kit.box(0.8, 1.2, 0.35, 6.4, 1.5, 3.3, m.dark)
  const lever = kit.box(0.1, 0.6, 0.1, 6.4, 1.75, 3.55, m.bright); lever.rotation.x = -0.5
  kit.hitbox(1.3, 1.9, 1.0, {
    label: () => step === 'switch' ? `[${g.verb}] ${c.breaker}` : c.breaker, peek: () => c.breakerPeek,
    use: () => {
      if (!mission.running) return
      if (step === 'talk' || step === 'install') { g.ui.toast(c.breaker, c.breakerEarly); return }
      if (step !== 'switch') return
      step = 'diagnose'; lever.rotation.x = 0.5
      g.fx.noise = 1; g.sfx.bad(); g.ui.toast(c.dark, c.darkBody, 'bad'); g.ui.say(c.darkRadio)
    },
  }).position.set(6.4, 1.5, 3.7)
  // What the place has when the rig is off: one bulb under the shed roof, two on posts.
  const yard = [[-5.5, 4, -8], [2.4, 4, -7.6], [7, 3.6, 6], [-7, 3.6, 5]].map(([x, y, z], i) => {
    const l = new THREE.PointLight(0xffffff, 5, 11, 1.1); l.position.set(x, y, z); kit.scene.add(l)
    if (i > 1) kit.box(0.14, y, 0.14, x, y / 2, z, m.metal, true)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), m.bright); bulb.position.set(x, y, z); kit.scene.add(bulb)
    return { l, bulb }
  })

  // --- Symptom printer and the two bins ---
  kit.box(1.2, 1.1, 0.9, -2.8, 0.55, 3.6, m.mid, true); kit.box(0.9, 0.06, 0.4, -2.8, 1.14, 3.75, m.metal)
  const tickets = shuffle(c.tickets)
  let current: THREE.Mesh | null = null
  function printNext() {
    const tk = tickets[sorted]
    const o = kit.box(0.7, 0.9, 0.02, -2.8, 1.6, 3.6, m.bright)
    const face = kit.card(0.68, 0.88, 300, (q, W, HH) => paintPanel(q, W, HH, c.ticketHead, tk.t, 27, true), o); face.mesh.position.z = 0.02
    const back = kit.card(0.68, 0.88, 300, (q, W, HH) => paintPanel(q, W, HH, c.ticketHead, tk.t, 27, true), o); back.mesh.position.z = -0.02; back.mesh.rotation.y = Math.PI
    carry.add('tk' + sorted, o, tk.t, [1, 1.2, 0.8], c.ticketPick)
    current = o
  }
  for (const [key, z] of [['model', 0.4], ['deploy', 4.2]] as const) {
    const x = -11.2
    const bin = c.bins[key]
    kit.box(1.1, 1.0, 1.5, x, 0.5, z, m.dark, true); kit.box(1.2, 0.08, 1.6, x, 1.02, z, m.metal)
    const s = kit.sign(bin.name, bin.sub, 2.6); s.position.set(-12.2, 2.9, z); s.rotation.y = Math.PI / 2
    kit.hitbox(1.6, 2.8, 2.2, {
      label: () => carry.held ? `[${g.verb}] ${bin.name}` : bin.name, peek: () => '',
      use: () => sort(),
    }).position.set(x, 1.4, z)
    kit.throws.push({ pos: new THREE.Vector3(x, 1.2, z), name: () => carry.held?.id.startsWith('tk') ? bin.name : null, use: () => sort() })
    function sort() {
        if (!carry.held?.id.startsWith('tk')) return
        const tk = tickets[sorted]
        if (tk.to !== key) { mission.bad(c.wrongBin, tk.why, c.binNudge); return }
        const o = carry.held.obj
        carry.put(new THREE.Vector3(x, 0.9, z), new THREE.Euler(Math.PI / 2, 0, 0), 0.6, () => kit.scene.remove(o))
        current = null; sorted++
        mission.good(bin.name, tk.why)
        if (sorted === tickets.length) { step = 'walk'; g.ui.toast(c.steady, c.steadyBody) }
    }
  }

  // --- The real flow: four rings to walk through ---
  const route = [[-10, 7.5], [-6, -6.2], [2.2, -7], [9.5, 6.5]] as const
  const rings = route.map(([x, z], i) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xffffff })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.03, z); kit.scene.add(r)
    const s = kit.card(2.2, 0.7, 440, (q, W, HH) => { q.fillStyle = '#fff'; q.fillRect(0, 0, W, HH); q.fillStyle = '#000'; q.textAlign = 'center'; q.font = `800 72px ${CANVAS_STENCIL}`; q.fillText(`${i + 1}  ${c.walk[i].toUpperCase()}`, W / 2, 96, W - 24) })
    s.mesh.position.set(x, 2.6, z)
    return { r, s: s.mesh, x, z }
  })

  // --- The runbook ---
  kit.box(1.8, 0.9, 1.0, 9.8, 0.45, -3.4, m.mid, true)
  const book = kit.box(0.7, 0.12, 0.9, 9.8, 1.0, -3.4, m.bright)
  const cover = kit.card(0.66, 0.86, 300, (q, W, HH) => paintPanel(q, W, HH, c.manual, 'FIELD MANUAL', 30), book); cover.mesh.rotation.x = -Math.PI / 2; cover.mesh.position.y = 0.065
  carry.add('manual', book, c.manualText, [1.2, 1.2, 1.2], c.manualPick, 0.3)
  const dust = kit.dust({ x0: -11, x1: 11, y0: 0.5, y1: 8, z0: -8, z1: 8 }, 90)
  fieldNotes(g, 'l5', [[11.4, -9.6], [-11.4, -10.6], [11.4, 9.4]])
  kit.shadowsOn()
  const guide = marker(kit.scene)

  const mission = new Mission(g, 'l5', c.mission, {
    begin: () => {},
    step: () => ({ talk: 0, install: 1, switch: 2, diagnose: 3, walk: 4, manual: 5, leave: 5, end: 5 })[step],
    clear: () => { carry.giveBack() },
    achs: ['handover'],
    stats: () => [[`${told.filter(Boolean).length}/3`, c.criteria], [`${sorted}/${tickets.length}`, c.ticketHead]],
    cleared: () => { if (mission.miss === 0) g.unlock('handover') },
  })

  let gateOpen = 0
  return {
    id: 'l5', title: t.floors.l5, music: 'field', bounds: { x0: -12.6, x1: 12.6, z0: -11.6, z1: 14.5 }, spawn: [0, 8.8, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    objective() {
      if (!mission.running || step === 'end') return t.doneObj
      if (carry.held) return carry.held.id === 'manual' ? c.objCarryManual : carry.held.id.startsWith('tk') ? c.objCarryTicket : c.objCarryMod
      return c.objs[step]
    },
    update(dt, time, active) {
      const p = g.player.pos
      if (mission.tick(dt, active)) {
        const list = step === 'diagnose' ? tickets.map((_, i) => i < sorted) : step === 'walk' ? rings.map((_, i) => i < walked) : [...told, installed > 0, installed > 1]
        mission.hud([], list.map((x) => x ? true : undefined))
        if (step === 'diagnose' && !current && !carry.held) printNext()
        if (step === 'walk') {
          const r = rings[walked]
          if (Math.hypot(p.x - r.x, p.z - r.z) < 1.15) {
            walked++; g.sfx.ok(); g.ui.toast(c.walk[walked - 1], c.walkOk); sparks.burst(new THREE.Vector3(r.x, 0.4, r.z), 40, 3)
            if (walked === rings.length) { step = 'manual'; mission.good(c.walkDone, c.walkDoneBody) }
          }
        }
        if (step === 'leave' && p.z > 12.4) { step = 'end'; mission.finish() }
      }
      carry.update(dt)

      // Lab light off → the yard lights carry it, and flicker until the causes are sorted.
      const lab = step === 'talk' || step === 'install' || step === 'switch'
      const trouble = step === 'diagnose' ? 1 - sorted / tickets.length : 0
      const flick = trouble > 0 && !g.reduceMotion ? (Math.sin(time * 23) * Math.sin(time * 7.3) > 0.75 - trouble * 0.9 ? 0.25 : 1) : 1 - trouble * 0.5
      for (const r of rig) { r.l.intensity += ((lab ? 34 : 0) - r.l.intensity) * Math.min(1, dt * 5); r.head.material = lab ? m.bright : m.off }
      for (const y of yard) { y.l.intensity = (lab ? 2 : 15) * flick; y.bulb.material = lab || flick < 0.5 ? m.off : m.bright }
      hemi.intensity = lab ? 0.5 : 0.24 + 0.16 * (1 - trouble)

      // Their work goes on whatever we do.
      for (const r of rollers) r.rotation.y += dt * 3
      for (const x of boxes) { x.position.x += dt * 0.7; if (x.position.x > -2.2) x.position.x = -7.9 }
      wheel.rotation.y += dt * 1.4
      folk.forEach((f, i) => {
        const want = Math.hypot(p.x - f.x, p.z - f.z) < 4.5 ? Math.atan2(p.x - f.x, p.z - f.z) : f.yaw
        let d = want - f.p.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d))
        f.p.rotation.y += d * Math.min(1, dt * 4)
        f.p.position.y = g.reduceMotion ? 0 : Math.abs(Math.sin(time * 1.3 + i * 2)) * 0.015
      })
      rings.forEach((r, i) => { const on = step === 'walk' && i === walked; r.r.visible = r.s.visible = on; r.s.lookAt(p.x, 2.6, p.z); r.r.scale.setScalar(1 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.06)) })

      gateOpen += ((step === 'leave' || step === 'end' ? 1 : 0) - gateOpen) * Math.min(1, dt * 1.5)
      leaves.forEach((l, i) => { l.rotation.y = (i ? -1 : 1) * gateOpen * 1.5 })
      gateWall.x0 = gateOpen > 0.7 ? 999 : -3.2; gateWall.x1 = gateOpen > 0.7 ? 999 : 3.2

      const who = folk.find((_, i) => !told[i])
      const spot = carry.held ? (carry.held.id === 'manual' ? [spots[2][0], 2.5, spots[2][1]] : null)
        : step === 'talk' && who ? [who.x, 2.5, who.z] : step === 'install' ? [6.8, 2.2, 2.2] : step === 'switch' ? [6.4, 2.9, 3.5]
          : step === 'diagnose' ? [-2.8, 2.6, 3.6] : step === 'walk' ? [rings[walked].x, 3.5, rings[walked].z] : step === 'manual' ? [9.8, 2.0, -3.4] : step === 'leave' ? [0, 3.0, 11] : null
      guide.visible = mission.running && !!spot
      if (spot) guide.position.set(spot[0], spot[1] + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.1), spot[2])
      guide.rotation.y += dt * 2
      demo.update(dt, time); sparks.update(dt); dust(dt, time)
    },
  }
}
