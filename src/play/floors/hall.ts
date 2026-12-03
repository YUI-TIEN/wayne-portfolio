import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, lambert, paintPanel, type AABB, type Bounds } from '../engine/kit'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import { type Lang } from '../i18n'
import { Mission, type MissionCopy } from './mission'
import { exitLift, fieldNotes } from './common'

// L2 · Broadcast Hall — AI Character Live Runtime, as a deduction case.
// "Minute 72": a performer stopped mid-sentence on air. The player walks through
// a tape of that night at four moments, listens to the crew, reads what lies
// around, and fills in a report from the words found on the way.
// The crew and the case are invented for the game. What they act out is real:
// persona and session data shared one process, it ran out of memory, and the
// character froze live. The four silhouettes are the real characters, by name.

type Kind = 'name' | 'thing' | 'place' | 'time' | 'why' | 'room'
type Word = 'otto' | 'wren' | 'iris' | 'marlow' | 'script' | 'slips' | 'cards' | 'sheet' | 'mark' | 'back' | 'desk' | 'stage' | 't0' | 't1' | 't2' | 't3' | 'false' | 'air' | 'fuse' | 'still' | 'empty' | 'bigger'
const KIND: Record<Word, Kind> = {
  otto: 'name', wren: 'name', iris: 'name', marlow: 'name', script: 'thing', slips: 'thing', cards: 'thing', sheet: 'thing', mark: 'thing',
  back: 'place', desk: 'place', stage: 'place', t0: 'time', t1: 'time', t2: 'time', t3: 'time', false: 'why', air: 'why', fuse: 'why', still: 'room', empty: 'room', bigger: 'room',
}
const TIMES = ['00:02', '00:31', '00:58', '01:12']
type ClueId = 'open' | 'lines' | 'plate' | 'roster' | 'cabinet' | 'log' | 'pair' | 'hush' | 'swap' | 'chat' | 'gulls' | 'usher' | 'troll' | 'panel' | 'call' | 'fuse' | 'space' | 'frozen' | 'door' | 'page41' | 'off' | 'audience' | 'kept' | 'lamp' | 'plan' | 'quote' | 'tray'
/** Where a clue is found: moment, position, size of the hit box, words it gives. */
const CLUES: Record<ClueId, { m: number; at: [number, number, number]; size?: [number, number, number]; words: Word[] }> = {
  open: { m: 0, at: [0, 2.0, -9.5], size: [1.4, 2.4, 1.6], words: ['otto', 'stage'] },
  lines: { m: 0, at: [-3.6, 1.1, -7.2], words: ['script', 'mark'] },
  plate: { m: 0, at: [-7.6, 1.35, 3.2], size: [1.2, 0.8, 0.8], words: ['wren', 'desk'] },
  roster: { m: 0, at: [-10.3, 1.9, -1.2], size: [0.9, 1.8, 1.8], words: ['iris', 'marlow'] },
  cabinet: { m: 0, at: [9.6, 1.0, -3.6], size: [1.5, 2.0, 1.3], words: ['sheet', 'back'] },
  log: { m: 0, at: [-7.9, 1.2, -4.3], size: [1.1, 0.9, 1.1], words: ['false'] },
  pair: { m: 0, at: [-8.6, 1.2, -1.3], size: [1.1, 2, 1.6], words: [] },
  hush: { m: 0, at: [-9.9, 2.2, -5.9], size: [1.2, 1.5, 0.9], words: ['air'] },
  swap: { m: 1, at: [-10.3, 1.9, -1.2], size: [0.9, 1.8, 1.8], words: [] },
  chat: { m: 1, at: [8.6, 1.1, 0.9], words: ['slips'] },
  gulls: { m: 1, at: [4.9, 1.2, -0.6], words: ['sheet', 'back'] },
  usher: { m: 1, at: [-8.6, 1.2, 2.5], words: ['cards'] },
  troll: { m: 1, at: [1.5, 1.35, -1.9], size: [1.2, 1.1, 1.2], words: [] },
  panel: { m: 2, at: [-8.2, 1.3, -4.4], size: [1.4, 2, 1.6], words: [] },
  call: { m: 2, at: [-3.6, 1.1, -7.2], words: ['iris'] },
  fuse: { m: 2, at: [10.2, 1.7, 5.9], size: [1, 1.8, 1.4], words: ['fuse'] },
  space: { m: 2, at: [8.6, 1.1, 0.9], words: ['slips', 'sheet'] },
  frozen: { m: 3, at: [0, 2.0, -9.5], size: [1.4, 2.4, 1.6], words: [] },
  door: { m: 3, at: [5.3, 1.3, -0.6], size: [1.4, 2.6, 2.2], words: ['back'] },
  page41: { m: 3, at: [-3.6, 1.1, -7.2], words: ['script'] },
  off: { m: 3, at: [-8.2, 1.3, -4.4], size: [1.4, 2, 1.6], words: [] },
  audience: { m: 3, at: [-8.6, 1.2, 2.5], words: [] },
  kept: { m: 3, at: [4.4, 1.2, 1.9], words: [] },
  lamp: { m: 3, at: [3.4, 1.4, -7.3], size: [1, 2.4, 1], words: [] },
  // On the case desk once the second page is right.
  plan: { m: -1, at: [-1.9, 1.3, -1.9], size: [1.2, 0.9, 1.2], words: ['still', 'empty'] },
  quote: { m: -1, at: [1.9, 1.3, 0.2], size: [1.2, 0.9, 1], words: ['bigger'] },
  tray: { m: -1, at: [-1.9, 1.3, 0.2], size: [1.2, 0.9, 1], words: ['cards', 'mark', 'slips'] },
}
/** Blanks of each page in reading order. Slots with the same group may be filled in any order. */
const PAGES: { slots: Word[]; group?: number[] }[] = [
  { slots: ['otto', 'wren', 'marlow', 'iris'] },
  { slots: ['marlow', 'slips', 'back', 'sheet', 't2', 'iris', 'false', 't3'] },
  { slots: ['sheet', 'still', 'slips', 'cards', 'mark', 'empty'], group: [2, 3, 4] },
]

interface Copy {
  mission: MissionCopy
  words: Record<Word, string>; kinds: Record<Kind, string>
  clues: Record<ClueId, [string, string]>
  pages: { tab: string; head: string; text: string; ok: string; hint: string }[]
  listen: string; look: string; heard: string; noted: string; backroom: string; panelHead: string; rosterHead: string
  notebook: string; openBook: string; tape: string; nextMoment: string; moment: string; found: string
  bookLead: string; noWords: string; pick: string; submit: string; blank: string; locked: string; filled: string; evidence: string; none: string
  few: string; many: string; wrongHead: string; solvedHead: string
  play: string; objWalk: string; objBook: string[]; objMore: string; objPlan: string; objPlay: string; objWatch: string
  keeper: string; finale: string[]; after: string; whoShe: string; whoSub: string; tonight: string; tonightSub: string; statClues: string; statTries: string
  planRadio: string[]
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
      start: ['Last night she stopped in the middle of a sentence, seventy-two minutes in. I was not in the hall. The tape was.', 'The crew on it is made up. The failure is not: an early version of ours froze live on air. Find out why.'],
      end: 'Minute seventy-three. We had to build it twice to get there.',
      real: 'In the runtime',
      map: [
        ['Listened to what each of the crew does for her.', 'The runtime does those jobs: find a topic, generate the agenda, deliver the script, read the chat, go off script when the moment calls for it, remember returning viewers.'],
        ['Found her character sheet buried under one night of chat.', 'Persona data and live sessions once sat in one process. An hour into a stream it ran out of memory and the character froze.'],
        ['Gave her character a room nobody writes in, and the night a room of its own.', 'Stateless persona decoupled from stateful runtime.'],
      ],
      file: 'AI Character Live Runtime',
      body: 'A live runtime for AI Vtuber-style characters that can stream, publish videos and shorts, remember viewers, follow scripts, and run fully automated shows. Four characters are in active operation, with more than 3000 watch hours accumulated from real viewers.',
      href: '/en/project/persona-workflows/',
      more: [
        ['A/B test with Gamania.', 'Before their virtual talent 宮祈緣 went fully AI, we compared a human performer with the AI. Both sides agreed the AI ran it better.'],
        ['The debut of Dearu.', 'Viewers who wandered in watched to the end without realising it was AI.'],
      ],
    },
    words: {
      otto: 'Otto', wren: 'Wren', iris: 'Iris', marlow: 'Marlow', script: 'script pages', slips: 'chat slips', cards: 'viewer cards', sheet: 'her character sheet', mark: 'the place in the script',
      back: 'the back room', desk: 'the front desk', stage: 'the stage', t0: '00:02', t1: '00:31', t2: '00:58', t3: '01:12',
      false: 'it had rung three nights in a row for nothing', air: 'it could be heard on air', fuse: 'the fuse was about to go',
      still: 'a room nobody writes in', empty: 'a room that is emptied after every show', bigger: 'a bigger back room',
    },
    kinds: { name: 'Who', thing: 'What', place: 'Where', time: 'When', why: 'Why', room: 'Which room' },
    clues: {
      open: ['The Keeper, on stage', '"Good evening from the lamp room. The fog is in, the kettle is on. Otto, dear, you have handed me page two twice."'],
      lines: ['Someone in the wings, holding pages', '"Page three by the half hour. I keep a finger on the line she is at, so she always knows where she is."'],
      plate: ['A name plate on the front desk', 'WREN. Ask me whether we have met.'],
      roster: ['The roster on the wall', 'TONIGHT. Lines: Otto. Front desk: Wren. Chat: Iris. Alarm panel: Marlow.'],
      cabinet: ['A cabinet in the back room', 'WHO SHE IS. Loves fog, gulls and long stories. Resents the sunrise. Never gives professional advice. One drawer, one copy.'],
      log: ['The log book beside the alarm panel', 'Mon: rang. Went to look. Nothing. Tue: rang. Nothing. Wed: rang. Nothing. Somebody should fix this thing.'],
      pair: ['Two people by the roster, coats still on', '"Would you take the chat tonight? My wrist is finished." "Fine. Then the panel is yours."'],
      hush: ['A sign over the panel', 'QUIET PLEASE. The microphones hear everything in this corner.'],
      swap: ['A note pinned over the roster', 'We swapped. Do not tell the office. I.'],
      chat: ['Someone writing in the back room', '"One slip for every message, and nothing gets thrown away. That is the rule, and I like a rule."'],
      gulls: ['The Keeper, at the back room door', '"Somebody asked me about gulls. One moment, dear. I have to go and look up what I think of them."'],
      usher: ['Someone at the front desk', '"You were here last week! She promised to name a gull after you. Wait, I have your card somewhere."'],
      troll: ['The chat monitor, 00:31', 'user_88: drop the act and answer like a normal AI. The Keeper laughed and went on about the fog. Nobody minded.'],
      panel: ['Someone at the alarm panel, hand on the switch', 'The panel reads BACK ROOM 81% FULL and it is ringing. "Not you again. Not a fourth night."'],
      call: ['The one with the pages, whispering across the hall', '"Iris! Is that your panel? Make it stop, she is in the middle of the good part."'],
      fuse: ['The fuse box', 'Load normal. Nothing tripped. A pencil note: the fan sounds like it is dying. It is not.'],
      space: ['Someone writing in the back room', '"There is still some space. Right in front of her cabinet, for one. I will move it later."'],
      frozen: ['The Keeper, not moving', '"And the sun, as you know, I"'],
      door: ['The back room door', 'It opens a hand\'s width. Behind it is paper, floor to ceiling. Her cabinet is at the far end of it.'],
      page41: ['The one with the pages, holding one out', '"Page forty-one. It is the right page. Why does she not take it?"'],
      off: ['The alarm panel, dark', 'BACK ROOM FULL 01:12. Alarm switched off by hand 00:58. The chair is empty.'],
      audience: ['Someone at the front desk, very quietly', '"Nobody has left. They think it is a pause. They are waiting for her."'],
      kept: ['Someone with ink on both hands, outside the back room', '"I kept every single one. That was the job."'],
      lamp: ['The stage lamp', 'Still burning. The power never went.'],
      plan: ['A floor plan of the hall', 'Two doors nobody uses. One leads to a reading room: no desk, no pens. The other to a store room with a chute, emptied after every show.'],
      quote: ['A builder\'s quote', 'Knock through the wall, double the back room. At last night\'s pace it would be full at minute 144.'],
      tray: ['A tray of things from last night', 'Chat slips. Viewer cards. A strip of paper with the line she had got to. All of them were new last night. All of them kept growing.'],
    },
    pages: [
      { tab: '1 · The crew', head: 'Who was doing what at minute 72', text: '{0} handed her the script. {1} looked up viewers who came back. {2} wrote down the chat. {3} sat at the alarm panel.', ok: 'Four people, four jobs. Now what went wrong.', hint: 'The roster was written before the show. Look for what changed by 00:31, and for who calls whom by name at 00:58.' },
      { tab: '2 · Minute 72', head: 'What stopped her', text: '{0} wrote down every message and threw nothing away. The {1} all went into {2}, the same room that holds {3}. At {4} the alarm said the room was filling up, and {5} switched it off because {6}. At {7} it was full. She wanted to say what she thinks of the sun, and could not get to the drawer.', ok: 'Nobody did anything stupid. The room was built wrong.', hint: 'Go to the back room at all four moments and watch it fill. Then read the log book next to the panel.' },
      { tab: '3 · The repair', head: 'How it does not happen again', text: '{0} does not change during a show. It moves to {1}. {2}, {3} and {4} are different every night and keep growing. They go to {5}.', ok: 'That is the repair we made.', hint: 'Sort it by one question: is it still the same tomorrow night? And a bigger room only moves the minute it happens.' },
    ],
    listen: 'Listen', look: 'Look at', heard: 'Noted already', noted: 'Noted', backroom: 'Back room', panelHead: 'Alarm panel', rosterHead: 'Tonight',
    notebook: 'Notebook', openBook: 'Open the notebook', tape: 'Tape machine', nextMoment: 'Wind to', moment: 'Moment', found: 'Found',
    bookLead: 'Pick a gap, then a word. Words come from what you have seen and heard.', noWords: 'No fitting words yet. Look around at another moment.', pick: 'Words for this gap', submit: 'This is what happened', blank: '· · · · ·', locked: 'Finish the page before it first', filled: 'Fill every gap first.', evidence: 'Everything noted so far', none: 'Nothing yet.',
    few: 'Nearly. Two gaps or fewer are wrong.', many: 'This does not add up yet. Three or more gaps are wrong.', wrongHead: 'Does not add up', solvedHead: 'That is what happened',
    play: 'Play the night again', objWalk: 'Walk through the tape. Keys 1 to 4 change the moment', objBook: ['Notebook (N): who had which job?', 'Notebook (N): what stopped her at 01:12?', 'Notebook (N): how do we stop it from happening again?'], objMore: 'Listen to people and look at things with a light over them', objPlan: 'New papers on the case desk. Look at them', objPlay: 'The rooms are rebuilt. Press PLAY on the tape machine', objWatch: 'Watch the stage',
    keeper: 'The Keeper', finale: ['"And the sun, as you know, I"', '"have never forgiven. It turns up without asking, every single morning."'], after: 'Minute 73', whoShe: 'WHO SHE IS', whoSub: 'read only', tonight: 'TONIGHT', tonightSub: 'emptied after every show', statClues: 'clues', statTries: 'reports',
    planRadio: ['So the alarm was right, and the room was wrong.', 'I left some papers on your desk. Two of them help. One of them is what everybody suggests first.'],
  },
  'zh-tw': {
    mission: {
      rows: [
        ['專案', 'AI 角色直播 Runtime'],
        ['時間', '2025 到 2026 · MorphusAI 數位人格技術總監'],
        ['我的角色', '專案主導、人格設計、Runtime 除錯、直播流程負責人'],
        ['要解決的問題', 'AI 角色要讓人感覺是活的，又要穩到能連續直播好幾個小時。'],
      ],
      start: ['昨晚她講到一半停住了，開播第七十二分鐘。我不在現場，但錄影帶在。', '帶子裡的工作人員是虛構的，那次故障不是：我們早期的版本真的在直播中僵住過。查出原因。'],
      end: '第七十三分鐘。我們蓋了兩次，才走到這裡。',
      real: '在 Runtime 裡',
      map: [
        ['聽每個工作人員在為她做什麼。', 'Runtime 就是在做這些事：找直播主題、生議程、念腳本、看留言、看情況跳脫腳本、記得回來的觀眾。'],
        ['發現她的角色設定，被一整晚的留言埋住了。', '人格資料和直播 session 曾經擠在同一個進程裡，播了一個多小時記憶體溢出，角色當場僵住。'],
        ['給角色一間沒有人寫字的房間，今晚的事另外放。', '無狀態人格與有狀態 runtime 解耦。'],
      ],
      file: 'AI 角色直播 Runtime',
      body: '一套給 AI Vtuber 風格角色用的直播 runtime，可以開台、發影片跟短影音、記得觀眾、照腳本走、全自動開 show。目前有四個角色活躍運作，累積超過 3000 小時的真實觀看時數。',
      href: '/zh-tw/project/persona-workflows/',
      more: [
        ['跟遊戲橘子的 A/B Test。', '虛擬藝人「宮祈緣」正式上線全 AI 版之前，我們比對過真人扮演跟 AI 實操，雙方一致認為 AI 執行的表現更好。'],
        ['小鹿獸 Dearu 初配信。', '有陌生觀眾進來看到最後，都認不出是 AI。'],
      ],
    },
    words: {
      otto: 'Otto', wren: 'Wren', iris: 'Iris', marlow: 'Marlow', script: '腳本', slips: '留言紙條', cards: '觀眾卡片', sheet: '她的角色設定', mark: '腳本念到哪裡',
      back: '後面的房間', desk: '入口櫃台', stage: '舞台', t0: '00:02', t1: '00:31', t2: '00:58', t3: '01:12',
      false: '它連續三個晚上都白響', air: '聲音會被收進直播', fuse: '保險絲快燒了',
      still: '一間沒有人寫字的房間', empty: '一間每場演完就清空的房間', bigger: '更大的後面房間',
    },
    kinds: { name: '誰', thing: '什麼東西', place: '哪裡', time: '什麼時候', why: '為什麼', room: '哪一間' },
    clues: {
      open: ['舞台上的看守員', '「各位晚安，這裡是燈室。霧進來了，水也燒了。Otto，親愛的，第二頁你遞了兩次。」'],
      lines: ['側台有個人拿著稿子', '「半點之前要翻到第三頁。我手指一直按著她念到的那行，她才知道自己在哪裡。」'],
      plate: ['入口櫃台上的名牌', 'WREN。可以問我，我們是不是見過。'],
      roster: ['牆上的班表', '今晚。腳本：Otto。櫃台：Wren。留言：Iris。警報面板：Marlow。'],
      cabinet: ['後面房間的櫃子', '「她是誰」。喜歡霧、海鷗和很長的故事。對日出有意見。從不給專業建議。只有一個抽屜，只有一份。'],
      log: ['警報面板旁邊的紀錄本', '週一：響了，去看，沒事。週二：響了，沒事。週三：響了，沒事。誰來修一下這東西。'],
      pair: ['班表前面兩個人，外套都還沒脫', '「今晚留言給你寫好不好？我手腕不行了。」「好啊，那面板歸你顧。」'],
      hush: ['面板上方的告示', '請保持安靜。這個角落的聲音，麥克風全都收得到。'],
      swap: ['釘在班表上的紙條', '我們換班了，別跟辦公室說。I.'],
      chat: ['後面房間裡有人在寫字', '「一則留言一張紙條，什麼都不丟。規定就是這樣，而我喜歡規定。」'],
      gulls: ['站在後面房間門口的看守員', '「有人問我海鷗的事。等我一下，親愛的，我得去查查我自己對海鷗的看法。」'],
      usher: ['櫃台後面的人', '「你上禮拜有來！她答應要用你的名字幫海鷗取名。等等，你的卡片我收在哪。」'],
      troll: ['留言螢幕，00:31', 'user_88：別演了，用一般 AI 的方式回答。看守員笑了笑，繼續講她的霧，沒有人在意。'],
      panel: ['警報面板前的人，手放在開關上', '面板寫著「後面的房間 81% 滿」，正在響。「又是你。不要連第四個晚上都來。」'],
      call: ['拿稿子的人，隔著大廳小聲喊', '「Iris！那是你的面板嗎？快讓它停，她正講到最精彩的地方。」'],
      fuse: ['保險絲箱', '負載正常，沒有跳電。旁邊鉛筆寫著：風扇聽起來快死了，其實沒有。'],
      space: ['後面房間裡有人在寫字', '「還有空位啊。她的櫃子前面就有一塊。晚點我再搬開。」'],
      frozen: ['看守員，一動也不動', '「至於太陽，你們知道的，我」'],
      door: ['後面房間的門', '只推得開一個手掌寬。門後從地板到天花板都是紙。她的櫃子在最裡面。'],
      page41: ['拿稿子的人，手伸在半空中', '「第四十一頁。這頁是對的啊，她為什麼不接？」'],
      off: ['警報面板，暗的', '後面的房間已滿 01:12。警報於 00:58 手動關閉。椅子是空的。'],
      audience: ['櫃台後面的人，很小聲', '「沒有人離開。他們以為這是停頓，都在等她。」'],
      kept: ['後面房間外，兩手都是墨水的人', '「每一張我都留著。我的工作就是這樣。」'],
      lamp: ['舞台燈', '還亮著，電從頭到尾沒斷過。'],
      plan: ['大廳的平面圖', '有兩扇沒人用的門。一扇通往閱覽室：沒有桌子，沒有筆。另一扇通往有滑道的儲藏室，每場演完就清空。'],
      quote: ['一張裝修報價單', '打掉牆壁，把後面的房間加大一倍。照昨晚的速度，它會在第 144 分鐘塞滿。'],
      tray: ['昨晚留下的一盤東西', '留言紙條、觀眾卡片，還有一條紙，寫著她念到哪一行。全都是昨晚才有的，而且一直變多。'],
    },
    pages: [
      { tab: '1 · 工作人員', head: '第 72 分鐘，誰在做什麼', text: '{0} 遞腳本給她。{1} 負責查回來的觀眾。{2} 把留言寫下來。{3} 坐在警報面板前。', ok: '四個人，四份工作。接下來查哪裡出錯。', hint: '班表是開播前寫的。看看 00:31 之前什麼變了，還有 00:58 誰喊了誰的名字。' },
      { tab: '2 · 第 72 分鐘', head: '是什麼讓她停住', text: '{0} 把每則留言都寫下來，一張也不丟。所有的 {1} 都進了 {2}，而那裡同時放著 {3}。{4}，警報說房間快滿了，{5} 把它關掉，因為 {6}。{7}，房間滿了。她想講自己對太陽的看法，卻構不到那個抽屜。', ok: '沒有人做了什麼蠢事，是房間蓋錯了。', hint: '四個時間點都去後面的房間看一次，看它怎麼變滿。再去讀面板旁邊那本紀錄。' },
      { tab: '3 · 修法', head: '怎樣才不會再發生', text: '{0} 在演出中不會變，搬到 {1}。{2}、{3} 和 {4} 每晚都不一樣，而且一直變多，放到 {5}。', ok: '我們當時就是這樣修的。', hint: '用一個問題來分：明天晚上它還是一樣的嗎？另外，房間加大，只是把出事的那一分鐘往後挪。' },
    ],
    listen: '聽', look: '看', heard: '記過了', noted: '記下', backroom: '後面的房間', panelHead: '警報面板', rosterHead: '今晚',
    notebook: '筆記本', openBook: '打開筆記本', tape: '錄影帶機', nextMoment: '轉到', moment: '時間點', found: '已找到',
    bookLead: '先點一個空格，再選一個詞。詞來自你看過、聽過的東西。', noWords: '還沒有適合的詞，去別的時間點看看。', pick: '這格可以填的詞', submit: '事情就是這樣', blank: '· · · · ·', locked: '先完成前一頁', filled: '每一格都要填。', evidence: '目前記下的全部', none: '還沒有。',
    few: '很接近了，錯的不超過兩格。', many: '還兜不起來，錯了三格以上。', wrongHead: '兜不起來', solvedHead: '事情就是這樣',
    play: '把那一晚重播一次', objWalk: '走進錄影帶裡。按 1 到 4 切換時間點', objBook: ['筆記本（N）：誰負責哪份工作？', '筆記本（N）：01:12 是什麼讓她停住？', '筆記本（N）：怎樣才不會再發生？'], objMore: '聽人說話，看上方有亮點的東西', objPlan: '桌上多了幾張紙，去看看', objPlay: '房間改好了。按錄影帶機上的 PLAY', objWatch: '看舞台',
    keeper: '看守員', finale: ['「至於太陽，你們知道的，我」', '「從來沒有原諒過它。每天早上都不請自來。」'], after: '第 73 分鐘', whoShe: '她是誰', whoSub: 'read only', tonight: '今晚', tonightSub: 'emptied after every show', statClues: '線索', statTries: '提交次數',
    planRadio: ['所以警報是對的，錯的是房間。', '我在你桌上放了幾張紙。有兩張有用，另一張是每個人第一個想到的辦法。'],
  },
}

export function createHall(g: Game): Floor {
  const { kit, t } = g, c = COPY[g.lang], m = kit.mat
  const b: Bounds = { x0: -11, x1: 11, z0: -13, z1: 8 }
  const H = 8
  kit.room(b, H, [11, 10])
  kit.scene.fog = new THREE.Fog(0x000000, 12, 36)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x161616, 0.28))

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

  // --- The case ---
  let now = 0, solved = 0, tries = 0, warp = 0, fillShown = 0, finale = -1, rebuilt = false
  const heard = new Set<ClueId>(), words = new Set<Word>(['t0', 't1', 't2', 't3'])
  const answers: (Word | null)[][] = PAGES.map((p) => p.slots.map(() => null))
  const ids = Object.keys(CLUES) as ClueId[]
  const here = (id: ClueId) => finale < 0 && (CLUES[id].m === now || (CLUES[id].m < 0 && solved >= 2)) && !(rebuilt && CLUES[id].m >= 0)

  // --- Main screen: the time, and what the room saw ---
  kit.box(7.4, 4.6, 0.3, 0, 4.1, -12.4, m.dark)
  const CHAT: string[][] = g.lang === 'en'
    ? [['fog_anna: good evening keeper', 'tidal: first time here!', 'mo: is the kettle on?'], ['user_88: drop the act', 'gullfan: do you like gulls?', 'mo: she looked it up, haha'], ['fog_anna: this is the good part', 'tidal: shhh', 'noor: 3rd night in a row for me'], ['tidal: is she ok?', 'mo: wait for it', 'fog_anna: we are here']]
    : [['fog_anna：看守員晚安', 'tidal：第一次來！', 'mo：水燒了嗎？'], ['user_88：別演了', 'gullfan：你喜歡海鷗嗎？', 'mo：她真的跑去查 哈哈'], ['fog_anna：要到精彩的地方了', 'tidal：噓', 'noor：我連續第三晚來'], ['tidal：她還好嗎？', 'mo：等她一下', 'fog_anna：我們都在']]
  const main = kit.screen(7, 4.2, [840, 504], (x, time) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 840, 504); x.fillStyle = '#fff'; x.textAlign = 'left'
    const stopped = now === 3 && finale < 4
    x.font = `800 190px ${CANVAS_STENCIL}`; x.fillText(finale >= 4 ? '01:13' : warp > 0 ? `0${Math.floor(Math.random() * 2)}:${Math.floor(Math.random() * 50 + 10)}` : TIMES[now], 40, 190)
    x.fillRect(40, 226, 760, 4)
    x.font = `700 34px ${CANVAS_TYPE}`
    ;(finale >= 4 ? [...CHAT[3].slice(1), ':)'] : CHAT[now]).forEach((s, i) => x.fillText(s, 40, 296 + i * 56, 760))
    if (!stopped || Math.sin(time * 4) > 0) { x.beginPath(); x.arc(770, 60, 18, 0, 7); x.fill() }
    if (stopped) for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(Math.random() * 840, Math.random() * 504, 130, 4) }
  }, 0.12)
  main.mesh.position.set(0, 4.1, -12.2)

  // --- The back room ---
  const bx0 = 6, bx1 = 10.9, bz0 = -4.6, bz1 = 3.2, wallM = lambert(0x7a7a7a)
  const wall = (w: number, d: number, x: number, z: number) => { kit.box(w, 3.2, d, x, 1.6, z, wallM, true); kit.box(w + 0.1, 0.12, d + 0.1, x, 3.25, z, m.metal) }
  wall(0.2, 2.9, bx0, bz0 + 1.45); wall(0.2, 2.7, bx0, bz1 - 1.35); wall(bx1 - bx0, 0.2, (bx0 + bx1) / 2, bz0); wall(bx1 - bx0, 0.2, (bx0 + bx1) / 2, bz1)
  kit.box(0.24, 0.5, 2.3, bx0, 2.95, -0.6, m.metal)
  const roomSign = kit.sign(g.lang === 'en' ? 'BACK ROOM' : '後面的房間', 'everything goes in here', 2.6); roomSign.position.set(bx0 - 0.14, 3.75, -0.6); roomSign.rotation.y = -Math.PI / 2
  kit.spot({ x: 8.4, y: 5.6, z: -0.6 }, { x: 8.6, y: 0, z: -0.8 }, 26, 0.75, true, 10)
  const cab = new THREE.Group(); cab.position.set(9.6, 0, -3.9); kit.scene.add(cab)
  kit.box(1.4, 1.9, 0.9, 0, 0.95, 0, m.mid, false, cab); for (let i = 0; i < 3; i++) kit.box(1.2, 0.5, 0.04, 0, 0.4 + i * 0.58, 0.47, i === 2 ? m.bright : m.metal, false, cab)
  const cabTag = kit.card(1.2, 0.34, 300, (x, W, HH) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, HH); x.fillStyle = '#000'; x.textAlign = 'center'; x.font = `800 60px ${CANVAS_STENCIL}`; x.fillText(c.whoShe, W / 2, 64) }, cab)
  cabTag.mesh.position.set(0, 2.1, 0.3)
  kit.collide(9.6, -3.9, 1.4, 0.9)
  kit.box(1.5, 0.08, 0.9, 9.2, 0.82, 0.2, m.metal); for (const x of [8.5, 9.9]) kit.box(0.08, 0.8, 0.8, x, 0.4, 0.2, m.dark); kit.collide(9.2, 0.2, 1.5, 0.9)
  // Paper: one slip per message, filling the room from the floor up.
  const PN = 2600, slipGeo = new THREE.PlaneGeometry(0.42, 0.3), slipMat = lambert(0xf2f2f2, { side: THREE.DoubleSide, emissive: 0x222222 })
  const paper = new THREE.InstancedMesh(slipGeo, slipMat, PN), spill = new THREE.InstancedMesh(slipGeo, slipMat, 240), o3 = new THREE.Object3D()
  for (let i = 0; i < PN; i++) {
    const y = i / PN, front = Math.random() < 0.3
    // A third of them press against the door, where the player sees them.
    o3.position.set(front ? bx0 + 0.2 + Math.random() * 0.5 : bx0 + 0.3 + Math.random() * (bx1 - bx0 - 0.5), 0.03 + y * 3 + Math.random() * 0.08, front ? -1.6 + Math.random() * 2 : bz0 + 0.3 + Math.random() * (bz1 - bz0 - 0.6))
    o3.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.3, Math.random() * 6); o3.updateMatrix(); paper.setMatrixAt(i, o3.matrix)
  }
  for (let i = 0; i < 240; i++) { const d = Math.random() ** 2 * 3.4; o3.position.set(bx0 - 0.1 - d, 0.02 + Math.random() * Math.max(0.03, 1.5 - d * 1.2), -0.6 + (Math.random() - 0.5) * (2 + d)); o3.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.6, Math.random() * 6); o3.updateMatrix(); spill.setMatrixAt(i, o3.matrix) }
  paper.receiveShadow = spill.receiveShadow = true; paper.frustumCulled = spill.frustumCulled = false; kit.scene.add(paper, spill)
  const jam: AABB = { x0: 50, x1: 51, z0: 50, z1: 51 }; kit.colliders.push(jam)

  // --- The store room, only there once the repair is made ---
  const store = new THREE.Group(); store.position.set(8.6, 0, 5.6); store.visible = false; kit.scene.add(store)
  kit.box(2.6, 1.2, 1.6, 0, 0.6, 0, m.mid, false, store); kit.box(2.3, 0.1, 1.3, 0, 1.18, 0, m.off, false, store)
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(slipGeo, slipMat); s.position.set((Math.random() - 0.5) * 2, 1.26 + Math.random() * 0.3, (Math.random() - 0.5)); s.rotation.set(-Math.PI / 2 + Math.random() * 0.6, Math.random() * 0.6, Math.random() * 6); store.add(s) }
  const stSign = kit.sign(c.tonight, c.tonightSub, 2.4, store); stSign.position.set(0, 2.1, 0.6); stSign.rotation.y = Math.PI
  const st2 = kit.sign(c.tonight, c.tonightSub, 2.4, store); st2.position.set(0, 2.1, -0.82); st2.rotation.y = Math.PI

  // --- Front desk, panel, roster, wings, fuse box ---
  kit.box(3, 1.0, 0.9, -8.2, 0.5, 3.4, m.mid, true); kit.box(3.2, 0.08, 1.1, -8.2, 1.04, 3.4, m.metal)
  const plate = kit.card(0.8, 0.3, 200, (x, W, HH) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, HH); x.fillStyle = '#000'; x.textAlign = 'center'; x.font = `800 62px ${CANVAS_STENCIL}`; x.fillText('WREN', W / 2, 60) }); plate.mesh.position.set(-7.6, 1.26, 3.0); plate.mesh.rotation.y = Math.PI
  for (let i = 0; i < 24; i++) kit.box(0.24, 0.02, 0.16, -9.4 + (i % 8) * 0.06, 1.1 + Math.floor(i / 8) * 0.03, 3.4 + (i % 3) * 0.12, i % 2 ? m.bright : m.mid)
  kit.box(2.2, 0.9, 1.0, -9.6, 0.45, -4.4, m.mid, true)
  const panel = kit.screen(2.1, 1.3, [420, 260], (x, time) => {
    const on = now === 2 && finale < 0, dead = now === 3 && finale < 0, pct = finale >= 0 || rebuilt ? 4 : [2, 34, 81, 100][now]
    x.fillStyle = '#000'; x.fillRect(0, 0, 420, 260); x.fillStyle = '#fff'
    if (on && Math.sin(time * 10) > 0) { x.fillRect(0, 0, 420, 260); x.fillStyle = '#000' }
    x.textAlign = 'left'; x.font = `700 28px ${CANVAS_TYPE}`; x.fillText(c.backroom, 20, 42)
    x.font = `800 130px ${CANVAS_STENCIL}`; x.fillText(pct + '%', 18, 166); x.strokeStyle = x.fillStyle; x.lineWidth = 4; x.strokeRect(20, 190, 380, 36); x.fillRect(20, 190, 3.8 * pct, 36)
    if (dead) { x.font = `700 26px ${CANVAS_TYPE}`; x.fillText('ALARM OFF 00:58', 170, 42) }
  }, 0.1)
  panel.mesh.position.set(-10.86, 2.1, -4.4); panel.mesh.rotation.y = Math.PI / 2
  kit.box(0.3, 0.03, 0.4, -9.0, 0.94, -4.1, m.bright); kit.box(0.5, 0.06, 0.36, -9.4, 0.94, -4.7, m.dark)
  const hush = kit.sign(g.lang === 'en' ? 'QUIET' : '安靜', 'the microphones hear this', 1.7); hush.position.set(-10.86, 3.3, -6.2); hush.rotation.y = Math.PI / 2
  const roster = kit.card(1.7, 1.9, 420, (x, W, HH) => {
    paintPanel(x, W, HH, c.rosterHead, g.lang === 'en' ? 'Lines: Otto\nFront desk: Wren\nChat: Iris\nAlarm panel: Marlow' : '腳本：Otto\n櫃台：Wren\n留言：Iris\n警報面板：Marlow', 32, true)
    if (now > 0) { x.save(); x.translate(250, 300); x.rotate(-0.12); x.fillStyle = '#000'; x.fillRect(-110, -70, 250, 130); x.fillStyle = '#fff'; x.fillRect(-104, -64, 238, 118); x.fillStyle = '#000'; x.font = `700 34px ${CANVAS_TYPE}`; x.textAlign = 'left'; x.fillText(g.lang === 'en' ? 'We swapped.' : '我們換班了', -90, -18, 210); x.fillText('I.', 70, 34); x.restore() }
  })
  roster.mesh.position.set(-10.86, 2.0, -1.2); roster.mesh.rotation.y = Math.PI / 2
  kit.box(0.4, 1.2, 1.0, 10.75, 1.7, 5.9, m.metal); kit.box(0.06, 1.0, 0.8, 10.52, 1.7, 5.9, m.dark); for (let i = 0; i < 6; i++) kit.box(0.05, 0.16, 0.08, 10.48, 1.95 - (i % 2) * 0.4, 5.65 + Math.floor(i / 2) * 0.25, m.bright)
  const lampPost = new THREE.Group(); lampPost.position.set(3.4, 0, -7.6); kit.scene.add(lampPost)
  kit.cyl(0.05, 0.3, 2.4, 0, 1.2, 0, m.metal, 8, lampPost); kit.cyl(0.34, 0.24, 0.5, 0, 2.5, 0, m.bright, 12, lampPost); kit.collide(3.4, -7.6, 0.5, 0.5)

  // --- Case desk: tape machine, monitor, notebook ---
  kit.box(5.2, 0.9, 1.3, 0, 0.45, -0.9, m.mid, true); kit.box(5.4, 0.08, 1.5, 0, 0.94, -0.9, m.metal)
  const reels = [-0.42, 0.42].map((x) => { const r = kit.cyl(0.34, 0.34, 0.08, x, 1.28, -0.95, lambert(0xe0e0e0), 20); r.rotation.x = 0.5; for (let k = 0; k < 3; k++) { const s = kit.box(0.08, 0.1, 0.24, 0, 0, 0, m.dark, false, r); s.rotation.y = k * Math.PI * 2 / 3; s.position.set(Math.sin(k * Math.PI * 2 / 3) * 0.17, 0, Math.cos(k * Math.PI * 2 / 3) * 0.17) } return r })
  kit.box(1.9, 0.5, 0.8, 0, 1.14, -1.1, m.dark)
  kit.box(0.9, 0.7, 0.5, 1.5, 1.32, -1.0, m.dark); const mon = kit.card(0.8, 0.56, 260, (x, W, HH) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, HH); x.fillStyle = '#fff'; x.font = `700 24px ${CANVAS_TYPE}`; CHAT[now].forEach((s, i) => x.fillText(s, 10, 44 + i * 52, W - 20)) }); mon.mesh.position.set(1.5, 1.34, -0.73)
  const book = new THREE.Group(); book.position.set(-1.5, 1.02, -0.7); book.rotation.y = 0.2; kit.scene.add(book); kit.box(0.5, 0.05, 0.64, -0.26, 0, 0, m.bright, false, book); kit.box(0.5, 0.05, 0.64, 0.26, 0, 0, m.bright, false, book); kit.box(0.04, 0.07, 0.66, 0, 0, 0, m.dark, false, book)
  kit.hitbox(1.2, 0.9, 1.2, { label: () => `[${g.verb}] ${c.openBook}`, peek: () => 'N', use: () => openBook() }).position.set(-1.5, 1.2, -0.6)
  kit.hitbox(1.7, 1, 1.2, { label: () => rebuilt && finale < 0 ? `[${g.verb}] ${c.play}` : `[${g.verb}] ${c.nextMoment} ${TIMES[(now + 1) % 4]}`, peek: () => c.tape, use: () => { if (rebuilt) startFinale(); else go((now + 1) % 4) } }).position.set(0, 1.3, -0.8)
  const papers = new THREE.Group(); papers.visible = false; kit.scene.add(papers)
  for (const [x, z] of [[-1.9, -1.35], [2.3, -0.45], [-2.35, -0.5]]) { const p = kit.box(0.5, 0.02, 0.66, x, 1.0, z, m.bright, false, papers); p.rotation.y = x }

  // --- The crew. Silhouettes told apart by shape, not by face ---
  interface Actor { grp: THREE.Group; arm: THREE.Object3D; seed: number }
  function actor(prop: 'keeper' | 'pages' | 'tray' | 'pen' | 'panel', s = 1): Actor {
    const p = kit.person(0, 0, 0, s); kit.colliders.pop()
    const arm = new THREE.Group(); arm.position.set(0.28, 1.4, 0.05); p.add(arm)
    kit.cyl(0.06, 0.05, 0.6, 0, -0.1, 0.26, lambert(0x9a9a9a), 6, arm).rotation.x = Math.PI / 2 - 0.4
    if (prop === 'keeper') { kit.cyl(0.22, 0.5, 1.2, 0, 0.75, 0, lambert(0xd0d0d0), 10, p); kit.cyl(0.24, 0.24, 0.16, 0, 1.9, 0, m.bright, 12, p); for (let i = 0; i < 4; i++) kit.cyl(0.03, 0.03, 0.03, 0, 0.6 + i * 0.22, 0.42 - i * 0.06, m.off, 6, p).rotation.x = Math.PI / 2 }
    if (prop === 'pages') for (let i = 0; i < 3; i++) kit.box(0.34, 0.44, 0.01, i * 0.03, 0.05, 0.56 + i * 0.01, m.bright, false, arm)
    if (prop === 'tray') { kit.box(0.5, 0.03, 0.3, 0, 0, 0.55, m.metal, false, arm); for (let i = 0; i < 6; i++) kit.box(0.06, 0.2, 0.24, -0.2 + i * 0.08, 0.1, 0.55, m.bright, false, arm) }
    if (prop === 'pen') { kit.box(0.02, 0.2, 0.02, 0, 0, 0.56, m.bright, false, arm); const hair = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), m.dark); hair.position.set(0, 1.9, -0.12); p.add(hair) }
    if (prop === 'panel') { for (const x of [-1, 1]) kit.cyl(0.07, 0.07, 0.06, x * 0.17, 1.7, 0, m.bright, 8, p).rotation.z = Math.PI / 2; kit.box(0.36, 0.03, 0.05, 0, 1.9, 0, m.bright, false, p) }
    return { grp: p, arm, seed: Math.random() * 6 }
  }
  const cast5 = { keeper: actor('keeper', 1.05), otto: actor('pages'), wren: actor('tray', 0.94), marlow: actor('pen', 1.08), iris: actor('panel', 0.96) }
  type Pose = [x: number, z: number, yaw: number, y?: number] | null
  const POSE: Record<keyof typeof cast5, Pose[]> = {
    keeper: [[0, -9.7, 0, 0.9], [4.9, -0.6, Math.PI / 2], [0, -9.7, 0.2, 0.9], [0, -9.7, 0, 0.9]],
    otto: [[-3.6, -7.2, 0.9], [-3.6, -7.2, 0.9], [-3.6, -7.2, -0.9], [-3.6, -7.2, 1.9]],
    wren: [[-8.6, 2.4, Math.PI], [-8.6, 2.4, 0], [-8.6, 2.4, 0], [-8.6, 2.4, 2.4]],
    marlow: [[-8.7, -0.8, Math.PI], [8.6, 0.9, 1.9], [8.6, 0.9, 1.9], [4.4, 1.9, 2.0]],
    iris: [[-8.5, -1.8, 0], [-8.3, -4.4, -Math.PI / 2], [-8.3, -4.4, -Math.PI / 2], null],
  }

  // --- Clue targets and their lights ---
  const glint = new THREE.OctahedronGeometry(0.1, 0), glintM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
  const spots = ids.map((id) => {
    const q = CLUES[id], size = q.size ?? [1.1, 2.1, 1.1], person = !['plate', 'roster', 'cabinet', 'log', 'hush', 'swap', 'troll', 'fuse', 'door', 'off', 'lamp', 'plan', 'quote', 'tray'].includes(id)
    const box = kit.hitbox(size[0], size[1], size[2], {
      label: () => `[${g.verb}] ${person ? c.listen : c.look}`, peek: () => `${c.clues[id][0]}${heard.has(id) ? ` · ${c.heard}` : ''}`, use: () => note(id),
    })
    box.position.set(...q.at); kit.removeInteract(box)
    const light = new THREE.Mesh(glint, glintM); light.position.set(q.at[0], q.at[1] + (person ? 1.25 : size[1] / 2 + 0.35), q.at[2]); kit.scene.add(light)
    return { id, box, light }
  })
  exitLift(g, 2, 7.9, Math.PI)
  fieldNotes(g, 'l2', [[-5.4, -4.2], [4.2, 5.2], [-9.6, 7.0]])
  for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) kit.box(0.7, 0.9, 0.6, -5.2 + k * 0.95, 0.45, 4.4 + i * 1.5, m.dark)
  kit.collide(-2.85, 5.15, 5.6, 2.3)
  const keys = [-7, 0, 7].map((x) => kit.spot({ x: x * 0.8, y: 7.6, z: -4.5 }, { x, y: 1.2, z: -11 }, 40, 0.42))
  kit.spot({ x: 0, y: 7.4, z: 2.5 }, { x: 0, y: 0.8, z: -1.0 }, 24, 0.55)
  kit.spot({ x: -6.5, y: 6.8, z: -1 }, { x: -9.4, y: 0.8, z: -2.4 }, 26, 0.8)
  kit.spot({ x: -6.4, y: 6.8, z: 5 }, { x: -8.4, y: 0.8, z: 2.8 }, 20, 0.6, false)
  kit.box(21, 0.2, 0.2, 0, 7.5, -4.5, m.metal); kit.box(21, 0.2, 0.2, 0, 7.5, 2.5, m.metal)
  for (let i = 0; i < 9; i++) kit.cyl(0.16, 0.26, 0.45, -9 + i * 2.25, 7.15, -4.5, m.dark, 10).rotation.x = -0.5
  kit.beam(new THREE.Vector3(0, 7.3, -4.5), new THREE.Vector3(0, 0.9, -9.7), 1.6, 0.06)
  const dust = kit.dust({ x0: -9, x1: 9, y0: 1, y1: 7, z0: -11, z1: 4 }, 120)
  kit.shadowsOn()

  function arrange() {
    for (const k of Object.keys(cast5) as (keyof typeof cast5)[]) {
      const p = rebuilt && k !== 'keeper' ? POSE[k][k === 'iris' ? 1 : 3] : POSE[k][now], a = cast5[k].grp
      a.visible = !!p
      if (p) { a.position.set(p[0], p[3] ?? 0, p[1]); a.rotation.y = p[2] }
    }
    if (rebuilt) { cast5.marlow.grp.position.set(8.4, 0, 4.2); cast5.marlow.grp.rotation.y = 0 }
    for (const s of spots) { kit.removeInteract(s.box); if (here(s.id)) kit.interact.push(s.box) }
    const full = now === 3 && !rebuilt
    Object.assign(jam, full ? { x0: bx0 - 0.5, x1: bx0 + 0.4, z0: -1.7, z1: 0.5 } : { x0: 50, x1: 51, z0: 50, z1: 51 })
    spill.visible = full; plate.mesh.visible = now === 0
    roster.redraw(); mon.redraw()
  }
  function go(k: number) {
    if (k === now || !mission.running || finale >= 0 || rebuilt) return
    now = k; warp = 0.5; g.fx.noise = 0.9; g.sfx.zip(); g.ui.hand(null); speech = 0
    // Nobody is left standing inside the paper.
    if (k === 3 && g.player.pos.x > bx0 - 1 && g.player.pos.z > bz0 && g.player.pos.z < bz1) { g.player.pos.x = 3.6; g.player.pos.z = -0.6; g.player.vel.set(0, 0, 0) }
    if (k === 3) g.sfx.thud(0.8)
    arrange()
  }

  let speech = 0
  function note(id: ClueId) {
    const [who, text] = c.clues[id], fresh = CLUES[id].words.filter((w) => !words.has(w))
    let again = false
    if (!heard.has(id)) { heard.add(id); fresh.forEach((w) => words.add(w)); g.sfx.pick(); mission.calm() } else { again = true; g.sfx.radio() }
    g.ui.hand(text, who, fresh.length ? `+ ${c.noted}: ${fresh.map((w) => c.words[w]).join(' · ')}` : again ? c.heard : c.noted)
    speech = 14
  }

  // --- The notebook ---
  let page = 0, slot = 0
  function openBook() {
    if (g.mode !== 'play' || finale >= 0) return
    page = Math.min(solved, 2); slot = Math.max(0, answers[page].indexOf(null))
    let said = ''
    g.ui.hand(null)
    g.showSheet((root) => {
      const box = h('div', { class: 'case' }); root.append(h('span', { class: 'label' }, c.notebook), box)
      const draw = () => {
        const p = PAGES[page], done = page < solved, a = answers[page], copy = c.pages[page]
        const tabs = h('span', { class: 'seg' }, ...c.pages.map((q, i) => {
          const x = button(q.tab, () => { if (i > solved) { said = c.locked; draw(); return } page = i; slot = Math.max(0, answers[i].indexOf(null)); said = ''; draw() })
          x.setAttribute('aria-pressed', String(i === page)); if (i > solved) x.setAttribute('aria-disabled', 'true')
          return x
        }))
        // The report: text with gaps.
        const body = h('p', { class: 'report' })
        for (const part of copy.text.split(/(\{\d\})/)) {
          const n = part.match(/\{(\d)\}/)
          if (!n) { body.append(part); continue }
          const i = Number(n[1]), w = a[i]
          const x = button(w ? c.words[w] : c.blank, () => { slot = i; draw() }, 'gap' + (w ? '' : ' none'))
          x.dataset.slot = String(i); x.setAttribute('aria-pressed', String(!done && i === slot)); x.setAttribute('aria-label', `${c.kinds[KIND[p.slots[i]]]}: ${w ? c.words[w] : '…'}`)
          if (done) x.disabled = true
          body.append(x)
        }
        const kind = KIND[p.slots[slot]], fit = [...words].filter((w) => KIND[w] === kind)
        const chips = h('div', { class: 'wordlist' }, ...fit.map((w) => {
          const x = button(c.words[w], () => { a[slot] = w; g.sfx.ui(); said = ''; const n = a.indexOf(null); if (n >= 0) slot = n; draw() })
          x.dataset.w = w; x.setAttribute('aria-pressed', String(a[slot] === w))
          return x
        }))
        const list = h('details', { class: 'evidence' }, h('summary', {}, `${c.evidence} (${heard.size})`),
          ...(heard.size ? ids.filter((i) => heard.has(i)).sort((x, y) => CLUES[x].m - CLUES[y].m).map((i) => h('p', {}, h('b', {}, `${CLUES[i].m < 0 ? '+' : TIMES[CLUES[i].m]} · ${c.clues[i][0]}`), ' ', c.clues[i][1])) : [h('p', {}, c.none)]))
        box.replaceChildren(
          h('h2', {}, copy.head), tabs, body,
          ...(done ? [h('p', { class: 'why' }, copy.ok)] : [
            h('span', { class: 'label' }, `${c.pick} · ${c.kinds[kind]}`), fit.length ? chips : h('p', {}, c.noWords),
            h('p', { class: 'said', role: 'status' }, said || c.bookLead)]),
          h('div', { class: 'actions' }, ...(done ? [] : [button(c.submit, () => { said = submit(); if (said) draw() }, 'primary')]), button(t.resume, () => g.resume(), done ? 'primary' : '')),
          list)
      }
      draw()
    })
  }
  /** Returns what to say on the page, or nothing when the page was right. */
  function submit(): string {
    const p = PAGES[page], a = answers[page]
    if (a.includes(null)) return c.filled
    tries++
    const grp = p.group ?? [], want = grp.map((i) => p.slots[i])
    let wrong = p.slots.filter((w, i) => !grp.includes(i) && a[i] !== w).length
    for (const i of grp) { const k = want.indexOf(a[i] as Word); if (k >= 0) want.splice(k, 1); else wrong++ }
    if (wrong) { mission.bad(c.wrongHead, wrong <= 2 ? c.few : c.many, c.pages[page].hint); return wrong <= 2 ? c.few : c.many }
    solved++; slot = 0
    mission.good(c.solvedHead, c.pages[page].ok); g.sfx.stamp()
    g.resume()
    if (solved === 2) { papers.visible = true; g.ui.say(c.planRadio); arrange() }
    if (solved === 3) rebuild()
    return ''
  }
  function rebuild() {
    rebuilt = true; now = 3; warp = 0.7; g.fx.noise = 1; g.sfx.thud(1); g.player.shake = 0.4
    store.visible = true; roomSign.visible = false
    const s = kit.sign(c.whoShe, c.whoSub, 2.6); s.position.copy(roomSign.position); s.rotation.y = -Math.PI / 2
    arrange()
  }
  function startFinale() { if (finale >= 0) return; finale = 0; g.sfx.ui(); g.ui.hand(null); arrange() }

  const mission = new Mission(g, 'l2', c.mission, {
    begin: () => { arrange() },
    step: () => solved,
    clear: () => { g.ui.hand(null); g.ui.orders(null) },
    achs: ['onair'],
    stats: () => [[`${heard.size}/${ids.length}`, c.statClues], [String(tries), c.statTries]],
    cleared: () => { if (mission.miss === 0) g.unlock('onair') },
  })
  arrange()

  return {
    id: 'l2', title: t.floors.l2, music: 'hall', bounds: { x0: -10.6, x1: 10.6, z0: -8.2, z1: 7.6 }, spawn: [0, 3, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    get answers() { return { pages: JSON.stringify(PAGES.map((p) => p.slots)), solved: String(solved), clues: JSON.stringify(ids.filter((i) => here(i) && !heard.has(i)).map((i) => c.clues[i][0])) } },
    key(code) {
      const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code)
      if (i >= 0) go(i)
      if (code === 'KeyN' && mission.running) openBook()
    },
    // Touch has no number keys: a tap on nothing winds the tape on.
    useAir() { if (g.input.isTouch) go((now + 1) % 4) },
    objective() {
      if (!mission.running) return t.doneObj
      if (finale >= 0) return c.objWatch
      if (rebuilt) return c.objPlay
      if (solved === 2 && ['plan', 'tray'].some((i) => !heard.has(i as ClueId))) return c.objPlan
      const need = new Set(PAGES[solved].slots)
      if ([...need].every((w) => words.has(w)) && heard.size >= [13, 18, 0][solved]) return c.objBook[solved]
      return heard.size < 3 ? c.objMore : c.objWalk
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        mission.hud([[c.found, `${heard.size}/${ids.length - (solved < 2 ? 3 : 0)}`]], PAGES.map((_, i) => i < solved ? true : undefined))
        if (!rebuilt) g.ui.orders(TIMES.map((x, k) => {
          const all = ids.filter((i) => CLUES[i].m === k), n = all.filter((i) => heard.has(i)).length
          return { id: k, text: `${n}/${all.length}`, marks: [{ g: String(k + 1), done: false }, { g: x, done: false }], left: n / all.length, here: k === now, busy: false, calm: true }
        })); else g.ui.orders(null)
        if (now === 2 && !rebuilt && Math.floor(time * 1.4) !== Math.floor((time - dt) * 1.4)) g.sfx.from({ x: -10, y: 2, z: -4.4 }, () => g.sfx.alarm(), 14)
        if (now < 3 && !rebuilt && Math.random() < dt * 3) g.sfx.from({ x: 8.6, y: 1, z: 0.9 }, () => g.sfx.tick(), 8)
        if (speech > 0) { speech -= dt; if (speech <= 0) g.ui.hand(null) }
        if (finale >= 0) {
          const was = finale; finale += dt
          const at = (s: number) => was < s && finale >= s
          if (at(0.6)) { g.ui.hand(c.finale[0], c.keeper); g.sfx.radio() }
          // The same silence as last night, long enough to worry.
          if (at(4)) { g.ui.hand(c.finale[1], c.keeper, c.after); g.sfx.ok(4); g.fx.flash = g.reduceMotion ? 0 : 0.1 }
          if (finale > 4 && finale < 8 && Math.random() < dt * 30) g.sfx.tick()
          if (at(8)) { g.ui.hand(null); mission.finish() }
        }
      }
      warp = Math.max(0, warp - dt)
      const want = rebuilt ? 0.004 : [0.012, 0.2, 0.52, 1][now]
      fillShown += (want - fillShown) * Math.min(1, dt * 5)
      paper.count = Math.round(PN * fillShown)
      // Wading through it is slow.
      const inRoom = g.player.pos.x > bx0 && g.player.pos.z > bz0 && g.player.pos.z < bz1
      g.player.load = inRoom ? 1 - fillShown * 0.75 : 1
      const still = now === 3 && finale < 4
      for (const k of Object.keys(cast5) as (keyof typeof cast5)[]) {
        const a = cast5[k], talk = k === 'keeper' && still ? 0 : g.reduceMotion ? 0.2 : 1
        a.arm.rotation.x = k === 'keeper' && still ? -0.9 : Math.sin(time * (k === 'marlow' ? 9 : 1.7) + a.seed) * 0.16 * talk - (k === 'keeper' ? 0.3 : 0)
        a.grp.rotation.z = Math.sin(time * 0.9 + a.seed) * 0.02 * talk
      }
      for (const s of spots) {
        s.light.visible = mission.running && here(s.id) && !heard.has(s.id)
        s.light.rotation.y += dt * 2
        s.light.scale.setScalar(1 + s.light.position.distanceTo(g.camera.position) * 0.09 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.12))
      }
      reels.forEach((r) => { r.rotation.y += dt * (warp > 0 ? 24 : still ? 0 : 1.4) })
      keys.forEach((l, i) => { const on = i === 1 || !still ? 40 : 10; l.intensity += (on - l.intensity) * Math.min(1, dt * 4) })
      if (!g.reduceMotion && !still) cast.forEach((q, i) => { q.grp.position.y = 1.1 + Math.abs(Math.sin(time * 1.7 + i * 1.3)) * 0.05; q.grp.rotation.z = Math.sin(time * 1.1 + i) * 0.02 })
      main.update(dt, time); panel.update(dt, time); dust(dt, time)
    },
  }
}
