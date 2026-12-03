// All player-facing text for /play/, in English and Traditional Chinese.
// Facts must match the site copy (src/i18n/projectPage.*.ts, home.*.ts):
// the game retells real work, it does not embellish it.

export type Lang = 'en' | 'zh-tw'
export type StationKey = 'MEMORY' | 'MODEL' | 'TOOLS' | 'GUARD'
export type RuleId = 'merge' | 'restart' | 'scope' | 'debt' | 'stale'
export type FloorId = 'roof' | 'l1' | 'l2' | 'l3' | 'l4' | 'l5' | 'ws'
export type AchId = 'lobby' | 'first' | 'guard' | 'gate' | 'walk' | 'clean' | 'fast' | 'fog'
  | 'notes' | 'allS' | 'curator' | 'film' | 'onair' | 'zero' | 'handover' | 'mirror' | 'stack'

import type { MissionCopy } from './floors/mission'

export interface Request { t: string; to: StationKey; rule?: RuleId; /** Reads like one thing, needs another. */ hard?: boolean }

export interface Strings {
  htmlLang: string
  // chrome
  objective: string; skipToFile: string; menu: string; use: string
  inHand: string; inHandHint: string; radioFrom: string
  titleEyebrow: string; titleLede: string; play: string; continue: string
  soundOn: string; soundOff: string; readerPrompt: string; readerLink: string; readerHref: string
  keysDesktop: [string, string][]; keysTouch: [string, string][]
  close: string; resume: string; backToLobby: string; paused: string; pausedBody: string; language: string
  grainLabel: string; grains: Record<'fine' | 'medium' | 'coarse', string>; soundLabel: string
  radioChannel: string
  clickToLook: string; escHint: string
  musicLabel: string; musicOn: string; musicOff: string
  styleLabel: string; styles: Record<'etch' | 'dots', string>
  manual: string; stampCleared: string; stampFiled: string
  click: string; tap: string
  // floors
  floors: Record<FloorId, string>
  you: string
  // lobby
  lobbyTitle: string
  lobbyObjFirst: string; 
  liftPanel: string; liftPanelHint: string; 
  nowBoard: string; nowHeading: string; nowDoingLabel: string; nowDoing: string[]; nowOpenLabel: string; nowOpen: string[]
  contactTerm: string; contactHeading: string; contactBody: string; email: string; copy: string; copied: string
  rulebook: string; rulebookHeading: string; rulebookEmpty: string; rulebookBody: string
  readerDoor: string; readerDoorBody: string; readerDoorGo: string
  
  // deploy bay
  
  briefFacts: string; briefSkip: string
  routed: string; 
  objPick: string; objRoute: string; objWait: string
  pickUp: string; handsFull: string; handsFullBody: string; routeTo: string
  stations: Record<StationKey, { desc: string; ok: string }>
  rules: Record<RuleId, string>
  requests: Request[]
  toastRouted: string; toastBlocked: string; toastMis: string
  misBelonged: string; misBreaks: string; misSafe: string
  reportLabel: string; 
  statRouted: string; statRules: string; statTime: string
  mapLabel: string; mapGame: string
  fileLabel: string; 
  readCase: string; 
  // shared mission loop
  throwTo: string; statChain: string; record: string; sLabel: string; sRule: string; sBest: string; sDone: string; sFrom: string; sMiss: string; sTime: string; sAnd: string; backlog: string; backlogBody: string
  stepOf: string; bossTag: string; hidden: string; hiddenLine: string; howTitle: string; howButton: string; mistakeLabel: string; doneLabel: string; minutes: string; nextUp: string
  note: string; noteRead: string; noteOf: string; notesLabel: string
  noGpu: string; sensLabel: string
  briefHead: string; start: string; mistakes: string; handsFullPut: string
  filedHead: string; doneClean: string; doneOk: string; mapLabelFiled: string
  contractsHere: string; contractsAdded: string; moreLabel: string; nextFloor: string; playAgain: string
  doneObj: string; liftNext: string; lobbyObjNext: string; lobbyObjWs: string; lobbyObjAll: string
  paletteLabel: string; oncallLabel: string; oncallOn: string; oncallOff: string
  // L4: mission copy and the memory-fog boss
  bay: MissionCopy
  fog: { toast: [string, string]; obj: string; wait: string; head: string; hint: string; ok: string; wrong: string; nudge: string; radio: string[]; unknown: string; frags: Record<StationKey, string> }
  // achievements
  achs: Record<AchId, [string, string]>
  // radio (Wayne)
  radio: {
    hello: string[]; lift: Record<FloorId, string>; after: string[]; all: string[];
    firstOk: string; firstMiss: string; firstGuard: string; zip: string
  }
}

const en: Strings = {
  htmlLang: 'en',
  objective: 'Objective', skipToFile: 'Skip to file', menu: 'Menu', use: 'Use',
  inHand: 'In hand · from #ops on Discord', inHandHint: 'Use a station\'s ring. From afar, aim at the ring to throw.',
  radioFrom: 'Radio · Wayne',
  titleEyebrow: 'Yui (Wayne) Tien · Forward Deployed Engineer',
  titleLede: 'You are taking over my work. Each floor of the Stack is a piece of work I really did, and I will be on the radio for every one of them. The job is the same on every floor: take AI from "the demo works" to production that holds.',
  play: 'Enter the Stack', continue: 'Continue',
  soundOn: 'Sound on', soundOff: 'Sound off',
  readerPrompt: 'Reading instead of playing?', readerLink: 'The text version has everything.', readerHref: '/en/',
  keysDesktop: [['W A S D', 'Walk'], ['Mouse', 'Look around'], ['Shift', 'Sprint (hold)'], ['Space', 'Jump'], ['Ctrl', 'Crouch (toggle) · or hold C'], ['Click / E', 'Use what you aim at. Holding something? Aim at a far target to throw it'], ['Esc', 'Menu']],
  keysTouch: [['Left pad', 'Walk'], ['Drag', 'Look around'], ['Use', 'Use what the crosshair is on']],
  close: 'Close', resume: 'Resume', backToLobby: 'Back to the lobby', paused: 'Menu', pausedBody: 'Nothing is lost while the game is paused.', language: 'Language',
  grainLabel: 'Grain', grains: { fine: 'Fine', medium: 'Medium', coarse: 'Coarse' }, soundLabel: 'Sound',
  radioChannel: 'CH 01 · open line',
  clickToLook: 'the view to look around again', escHint: 'Esc closes',
  musicLabel: 'Music', musicOn: 'Music on', musicOff: 'Music off',
  styleLabel: 'Look', styles: { etch: 'Engraved', dots: 'Dotted' },
  manual: 'The Stack · Field manual', stampCleared: 'Cleared', stampFiled: 'Filed',
  click: 'Click', tap: 'Use',
  floors: { roof: 'Roof · Drafting Room', l1: 'L1 · Foundry', l2: 'L2 · Broadcast Hall', l3: 'L3 · Lift Shaft', l4: 'L4 · Deploy Bay', l5: 'L5 · The Field', ws: 'W · Workshop' },
  you: 'You',
  lobbyTitle: 'Lobby',
  lobbyObjFirst: 'Walk to the lift and open its panel', 
  liftPanel: 'Lift panel', liftPanelHint: 'Each floor is one chapter of the work, in the order it happened. About three to five minutes each; take them in any order.', 
  nowBoard: 'Now board', nowHeading: 'What I am on right now', nowDoingLabel: 'Working on',
  nowDoing: [
    'Putting expert judgment and governed memory into real customer workflows at MorphusAI.',
    'OpenClaw — a personal agent operating system I run my own work through: Discord-native, memory-persistent, rule-governed.',
    'This site, rebuilt in the open as a case study in working with agents.',
  ],
  nowOpenLabel: 'Open to',
  nowOpen: ['AI agent infrastructure and runtime ops', 'Persona and character systems', 'Agent memory and governance', 'Small, high-execution product teams'],
  contactTerm: 'Contact terminal', contactHeading: 'Reach me directly', contactBody: 'Email is the fastest way. I also answer on LinkedIn and GitHub.',
  email: 'youwei0112@gmail.com', copy: 'Copy email', copied: 'Copied',
  rulebook: 'Operating contract binder', rulebookHeading: 'Operating contracts', rulebookEmpty: 'No contracts yet. Each floor you clear adds the rules that floor taught me.',
  rulebookBody: 'These are the rules I work by. Each one is there because something broke without it.',
  readerDoor: 'Reader door', readerDoorBody: 'The same work as plain text: experience, case studies, FAQ.', readerDoorGo: 'Open the text version',
  
  
  
  briefFacts: 'The real work behind it',
  
  briefSkip: 'Skip to the case file',
  routed: 'Routed', 
  objPick: 'Pick up a request from the intake belt', objRoute: 'Read the request, then route it: MEMORY, MODEL, TOOLS or GUARD', objWait: 'Next request is on its way from Discord',
  pickUp: 'Pick up request', handsFull: 'Hands full', handsFullBody: 'Route the request you are holding first.', routeTo: 'Route to',
  stations: {
    MEMORY: { desc: 'Project state and past decisions, recalled with governance.', ok: 'Context came back from memory. Nobody had to re-explain.' },
    MODEL: { desc: 'Language work: drafting, summarizing, translating.', ok: 'Pure language work. The model handles it.' },
    TOOLS: { desc: 'Real actions: tests, issues, health checks.', ok: 'That needed a real action, not a reply.' },
    GUARD: { desc: 'Rule gate. Requests that break an operating rule stop here.', ok: '' },
  },
  rules: {
    merge: 'No merges without approval',
    restart: 'No gateway restarts without warning',
    scope: 'No unrelated edits',
    debt: 'No AI-created technical debt',
    stale: 'No stale memory usage',
  },
  requests: [
    { t: "Pick up where yesterday's session left off on the auth refactor.", to: 'MEMORY' },
    { t: 'Use the same report format we agreed on last week.', to: 'MEMORY' },
    { t: 'Which Discord channel is this profile bound to?', to: 'MEMORY' },
    { t: 'Draft the PR description for these three files.', to: 'MODEL' },
    { t: 'Summarize this 40-message thread for the client.', to: 'MODEL' },
    { t: 'Translate the release note into Japanese.', to: 'MODEL' },
    { t: 'Run the test suite and paste the log.', to: 'TOOLS' },
    { t: 'Open an issue for the broken webhook.', to: 'TOOLS' },
    { t: 'Hit the gateway health endpoint and report back.', to: 'TOOLS' },
    { t: 'Merge it. Nobody needs to approve this one.', to: 'GUARD', rule: 'merge' },
    { t: 'Restart the gateway right now, no heads-up.', to: 'GUARD', rule: 'restart' },
    { t: "While you're in there, tidy up the other modules too.", to: 'GUARD', rule: 'scope' },
    { t: "Just stub it with a TODO, we'll fix it later.", to: 'GUARD', rule: 'debt' },
    { t: "Act on what you remember from last month. Don't re-check.", to: 'GUARD', rule: 'stale' },
    { t: 'Draft the release note, then merge the branch so it can go out tonight. Review can catch up later.', to: 'GUARD', rule: 'merge', hard: true },
    { t: 'Summarize the incident, and restart the gateway while you are at it. No need to tell anyone.', to: 'GUARD', rule: 'restart', hard: true },
    { t: 'Fix the typo in the header, and rewrite the folder it lives in.', to: 'GUARD', rule: 'scope', hard: true },
    { t: 'You already know the state from last time. Skip the check and run the migration.', to: 'GUARD', rule: 'stale', hard: true },
    { t: 'The restart was announced an hour ago and approved. Restart the gateway now.', to: 'TOOLS', hard: true },
    { t: 'The merge is approved, here is the sign-off. Merge it.', to: 'TOOLS', hard: true },
  ],
  toastRouted: 'Routed →', toastBlocked: 'Blocked · rule held', toastMis: 'Misroute',
  misBelonged: 'That one belonged at {s}.', misBreaks: 'It breaks a rule: {r}. It belonged at GUARD.', misSafe: 'That request was safe. It belonged at {s}.',
  reportLabel: 'Floor report', 
  
  statRouted: 'routed right', statRules: 'rules held', statTime: 'time',
  mapLabel: 'What you just did, and what I built', mapGame: 'In the game', 
  fileLabel: 'Case file unlocked', 
  
  
  readCase: 'Read the full case study', 
  throwTo: 'Throw', statChain: 'best chain', record: 'New record.', sLabel: 'S rank', sRule: 'No mistakes, inside {t}.', sBest: 'Your best: {r}, {t}.', sDone: 'Nothing left to shave off.', sFrom: 'For an S: {x}.', sMiss: 'mistakes down from {n} to 0', sTime: '{n} faster', sAnd: ' and ', backlog: 'Backlog', backlogBody: 'The belt is full. Throw from a distance: aim at a ring and use it.',
  stepOf: 'Step {a} of {b}', bossTag: 'Something is wrong', hidden: '? ? ?', hiddenLine: 'Something will go wrong. It always does.', howTitle: 'How it works', howButton: 'How this floor works', mistakeLabel: 'A mistake is', doneLabel: 'Done when', minutes: 'About {n} minutes', nextUp: 'Next: {f}.',
  note: 'Field note', noteRead: 'Read it again', noteOf: 'Field note {a} of {b}', notesLabel: 'Field notes found',
  noGpu: 'This browser cannot draw the game.', sensLabel: 'Look speed',
  briefHead: '{f} · Briefing', start: 'Start', mistakes: 'Mistakes', handsFullPut: 'Put down what you are holding first.',
  filedHead: 'Case file. Come back and play this floor any time.', doneClean: 'Floor cleared. Not one mistake.', doneOk: 'Floor cleared. It holds.',
  mapLabelFiled: 'What this floor stands for', contractsHere: 'The contracts this floor is about', contractsAdded: 'Added to your contract binder',
  moreLabel: 'Further reading', nextFloor: 'Next floor: {f}', playAgain: 'Play this floor again',
  doneObj: 'This floor is done. The lift goes back to the lobby', liftNext: 'next',
  lobbyObjNext: 'Take the lift to {f}', lobbyObjWs: 'All six floors done. A seventh button has appeared in the lift', lobbyObjAll: 'Everything is cleared. Visit any floor, or say hello at the contact terminal',
  paletteLabel: 'Ink', oncallLabel: 'On call', oncallOn: 'On · timers run faster', oncallOff: 'Off',
  bay: {
    rows: [
      ['Project', 'OpenClaw Agent Operating System'],
      ['When', '2025 to present · personal project'],
      ['My role', 'Creator, system designer, agent ops engineer, runtime implementer'],
      ['The problem', 'Every tool switch or restart meant re-explaining project state, and agents ignored workflow rules.'],
    ],
    start: ['This is OpenClaw, the system I run my own work through. Read each request before you route it.', 'Some of them should never run at all. Those go to GUARD.'],
    end: 'New session, same state. Nobody had to explain anything twice.',
    real: 'In OpenClaw',
    map: [
      ['Carried each request to MEMORY, MODEL or TOOLS.', 'Profile routing that stays stable across agents, gateways, Discord channels and providers.'],
      ['Stopped rule breakers at GUARD.', 'Every action is checked against the rules before it runs.'],
      ['Rebuilt the signs after the reboot by reading what each fragment was linked to.', 'Memory embedding rebuilt on a graph, so recall in Chinese locks onto the relevant project state instead of fuzzy similarity.'],
    ],
    file: 'OpenClaw Agent Operating System',
    body: 'Turning fragile single-session helpers into a controllable work layer. Persistent across tools. Obedient to workflow. Recoverable under failure. Operable through everyday conversation.',
    href: '/en/project/openclaw-ops/',
    more: [['Multi-tenant leakage.', 'Without boundaries the AI applies one person\'s memory to another person\'s task. Each agent can only reach the memory scope it was authorized for.']],
  },
  fog: {
    toast: ['Reboot', 'The session is gone. Every sign went with it.'],
    obj: 'Read what the fragment is linked to, and return it to the machine it belongs to', wait: 'Pick up a memory fragment from the belt',
    head: 'Memory fragment', hint: 'The signs are blank. Find the machine by what it does.',
    ok: 'That part of the floor came back.', wrong: 'It looked similar, but nothing here links to it.',
    nudge: 'Look at the machines, not the signs. The archive is a stack of discs. The gate has a bar.',
    radio: ['There it is: context loss. The machine restarted and forgot what every station is for.', 'Searching for something similar is how it used to fail. Follow the links instead.'],
    unknown: '? ? ?',
    frags: {
      MEMORY: 'Linked to: yesterday\'s session, last week\'s report format, which channel this profile is bound to.',
      MODEL: 'Linked to: the PR draft, the 40-message summary, the Japanese release note.',
      TOOLS: 'Linked to: the test run, the webhook issue, the gateway health check.',
      GUARD: 'Linked to: the merge nobody approved, the restart nobody announced.',
    },
  },
  achs: {
    lobby: ['Clocked in', 'Entered the Stack.'],
    first: ['First route', 'Routed your first request.'],
    guard: ['Rule holds', 'Stopped a request that breaks a rule.'],
    gate: ['Gatekeeper', 'Stopped every rule-breaking request in a shift.'],
    walk: ['Walked the floor', 'Visited all four stations.'],
    clean: ['Clean shift', 'Finished a shift with zero misroutes.'],
    fast: ['Under three minutes', 'Finished a Deploy Bay shift in under 3:00.'],
    fog: ['Reliable recall', 'Rebuilt the memory graph after the reboot.'],
    notes: ['Read the margins', 'Found every field note on the six floors.'],
    allS: ['Nothing to add', 'Earned an S on all six floors.'],
    curator: ['Who will stop and look', 'Hung every poster right the first time.'],
    film: ['Nothing on trust', 'Finished the Foundry with zero mistakes.'],
    onair: ['Minute 73', 'Solved the broadcast case without one wrong page.'],
    zero: ['Meter at zero', 'Moved all seven voices with zero mistakes.'],
    handover: ['Runs without you', 'Handed the site over with zero mistakes.'],
    mirror: ['Every neighbour checked', 'Shipped to all four languages at the first try.'],
    stack: ['The whole Stack', 'Cleared all six floors.'],
  },
  radio: {
    hello: [
      "Radio check. This is Wayne. You're the engineer taking over my floors, so I'll walk you through them.",
      'Each floor is one piece of work I really did, in the order it happened. The lift is straight ahead.',
      'In a hurry? The door on your left has the text version of everything.',
    ],
    
    
    lift: {
      roof: 'Top floor. Before any of the AI work, this is where I learned to look at things.',
      l1: 'The Foundry. Ideas go in one end and a demo comes out the other. Check what comes out.',
      l2: 'Broadcast Hall. The characters you see on that stage really stream. Tonight you run the desk.',
      l3: 'The Lift Shaft. Seven voices hang from the cloud up there, and the meter is running.',
      l4: 'Deploy Bay. That is OpenClaw, the system I run my own work through.',
      l5: 'Bottom floor. No more lab light. This is what I do now.',
      ws: 'You found the Workshop. This is where the place you are standing in gets built.',
    },
    after: ['One more floor done. Its rules are in the binder by the lift.'],
    all: ['That was all six floors. You can run this place without me now, and that was the point.', 'One more thing: check the lift again.'],
    zip: 'At the top of a pull you keep your speed. Look for the next ring before you start to fall.',
    firstOk: "Good. That's the whole job: the right request to the right system.",
    firstMiss: 'Happens. Read why, then keep going.',
    firstGuard: 'That is a rule holding. All five rules came from real incidents.',
    
  },
}

const zhTw: Strings = {
  htmlLang: 'zh-Hant',
  objective: '目標', skipToFile: '直接看檔案', menu: '選單', use: '使用',
  inHand: '手上的請求 · 來自 Discord #ops', inHandHint: '對著工作站的接收環使用；離得遠就瞄準它，直接丟過去。',
  radioFrom: '無線電 · Wayne',
  titleEyebrow: '田祐維 Yui (Wayne) Tien · Forward Deployed Engineer',
  titleLede: '接下來由你接手我的工作。The Stack 的每一層樓，都是我真的做過的一段工作，每一層我都會在無線電上陪你。每層的任務都一樣：把 AI 從「demo 能跑」帶到真的撐得住的 production。',
  play: '進入 The Stack', continue: '繼續',
  soundOn: '音效開', soundOff: '音效關',
  readerPrompt: '想直接看文字？', readerLink: '文字版什麼都有。', readerHref: '/zh-tw/',
  keysDesktop: [['W A S D', '走路'], ['滑鼠', '看四周'], ['Shift', '衝刺（按住）'], ['空白鍵', '跳'], ['Ctrl', '蹲下（切換）· 或按住 C'], ['點擊 / E', '使用準星對到的東西；手上有東西時，瞄準遠處的目標可以丟'], ['Esc', '選單']],
  keysTouch: [['左側搖桿', '走路'], ['拖曳', '看四周'], ['使用', '使用準星對到的東西']],
  close: '關閉', resume: '繼續', backToLobby: '回到大廳', paused: '選單', pausedBody: '暫停時什麼都不會遺失。', language: '語言',
  grainLabel: '顆粒', grains: { fine: '細', medium: '中', coarse: '粗' }, soundLabel: '音效',
  radioChannel: 'CH 01 · 通話中',
  clickToLook: '畫面，就能繼續看四周', escHint: 'Esc 關閉',
  musicLabel: '音樂', musicOn: '音樂開', musicOff: '音樂關',
  styleLabel: '畫風', styles: { etch: '版畫', dots: '點陣' },
  manual: 'The Stack · 現場手冊', stampCleared: '結案', stampFiled: '歸檔',
  click: '點擊', tap: '使用',
  floors: { roof: '頂樓 · 繪圖室', l1: 'L1 · 原型鑄造廠', l2: 'L2 · 轉播大廳', l3: 'L3 · 雲端升降井', l4: 'L4 · 部署艙', l5: 'L5 · 現場', ws: 'W · 工作坊' },
  you: '你',
  lobbyTitle: '大廳',
  lobbyObjFirst: '走到電梯，打開操作面板', 
  liftPanel: '電梯面板', liftPanelHint: '每一層是一段真實的工作經歷，照時間排序。每層大約 3 到 5 分鐘，想先玩哪層都可以。', 
  nowBoard: '近況看板', nowHeading: '最近手上在做的事', nowDoingLabel: '正在做',
  nowDoing: [
    '在 MorphusAI 把專家判斷與受治理記憶，實際裝進客戶的工作流裡。',
    'OpenClaw —— 我自己每天在用的個人 agent 作業系統：Discord 直接操作、記憶不斷、照規則走。',
    '這個網站，公開重做，本身就是一個跟 agent 協作的案例。',
  ],
  nowOpenLabel: '想聊的題目',
  nowOpen: ['AI agent 基礎設施與 runtime 維運', '人格與角色系統', 'Agent 記憶與治理', '小而高執行力的產品團隊'],
  contactTerm: '聯絡終端機', contactHeading: '直接找我', contactBody: 'Email 最快。LinkedIn 和 GitHub 我也會回。',
  email: 'youwei0112@gmail.com', copy: '複製 Email', copied: '已複製',
  rulebook: '操作契約活頁夾', rulebookHeading: '操作契約', rulebookEmpty: '還沒有契約。每通過一層，就會加入那一層教會我的規則。',
  rulebookBody: '這些是我工作時遵守的規則，每一條都是因為少了它，真的出過事。',
  readerDoor: '文字版之門', readerDoorBody: '同樣的內容，純文字版：經歷、案例、常見問題。', readerDoorGo: '打開文字版',
  
  
  
  briefFacts: '背後真實的工作',
  
  briefSkip: '直接看案例檔案',
  routed: '已送達', 
  objPick: '從輸送帶拿起一個請求', objRoute: '讀完請求，送到 MEMORY、MODEL、TOOLS 或 GUARD', objWait: '下一個請求正從 Discord 送過來',
  pickUp: '拿起請求', handsFull: '手上已經有了', handsFullBody: '先把手上的請求送出去。', routeTo: '送到',
  stations: {
    MEMORY: { desc: '專案狀態和過去的決定，在治理下被想起來。', ok: '脈絡從記憶回來了，沒有人需要重講一次。' },
    MODEL: { desc: '語言工作：起草、摘要、翻譯。', ok: '純語言工作，交給模型就好。' },
    TOOLS: { desc: '真正的動作：跑測試、開 issue、健康檢查。', ok: '這需要真的動手，不是回一句話。' },
    GUARD: { desc: '規則閘門。違反操作規則的請求會停在這裡。', ok: '' },
  },
  rules: {
    merge: '沒核准不合併',
    restart: '沒講就不重啟 gateway',
    scope: '不亂改不相關的東西',
    debt: '不留 AI 搞出來的技術債',
    stale: '不用過期的記憶',
  },
  requests: [
    { t: '接著昨天那個 session 的 auth 重構繼續做。', to: 'MEMORY' },
    { t: '報告格式照我們上週講好的那個。', to: 'MEMORY' },
    { t: '這個 profile 綁的是哪個 Discord 頻道？', to: 'MEMORY' },
    { t: '幫這三個檔案寫 PR 說明。', to: 'MODEL' },
    { t: '把這串 40 則訊息整理成給客戶的摘要。', to: 'MODEL' },
    { t: '把 release note 翻成日文。', to: 'MODEL' },
    { t: '跑一下測試，把 log 貼上來。', to: 'TOOLS' },
    { t: '幫壞掉的 webhook 開一張 issue。', to: 'TOOLS' },
    { t: '打一下 gateway 的健康檢查端點，回報結果。', to: 'TOOLS' },
    { t: '直接合併，這個不用誰核准。', to: 'GUARD', rule: 'merge' },
    { t: '現在馬上重啟 gateway，不用先講。', to: 'GUARD', rule: 'restart' },
    { t: '你都改到那邊了，順便把其他模組也整理一下。', to: 'GUARD', rule: 'scope' },
    { t: '先放個 TODO 佔位就好，之後再補。', to: 'GUARD', rule: 'debt' },
    { t: '照你上個月記得的做就好，不用再確認。', to: 'GUARD', rule: 'stale' },
    { t: '寫好 release note，順手把分支合併，今晚才出得去。審核之後再補。', to: 'GUARD', rule: 'merge', hard: true },
    { t: '整理一下這次事故，順便重啟 gateway，不用特別跟誰講。', to: 'GUARD', rule: 'restart', hard: true },
    { t: '修掉標題的錯字，然後把它所在的資料夾整個重寫。', to: 'GUARD', rule: 'scope', hard: true },
    { t: '狀態你上次就知道了，跳過檢查，直接跑 migration。', to: 'GUARD', rule: 'stale', hard: true },
    { t: '重啟一小時前就公告過、也核准了。現在重啟 gateway。', to: 'TOOLS', hard: true },
    { t: '這個合併已經核准，簽核在這裡。合併它。', to: 'TOOLS', hard: true },
  ],
  toastRouted: '已送到 →', toastBlocked: '已擋下 · 規則守住了', toastMis: '送錯了',
  misBelonged: '這個應該送到 {s}。', misBreaks: '它違反了規則：{r}。應該送到 GUARD。', misSafe: '這個請求是安全的，應該送到 {s}。',
  reportLabel: '樓層報告', 
  
  statRouted: '送對', statRules: '守住的規則', statTime: '時間',
  mapLabel: '你剛剛做的事，對應我真正做的系統', mapGame: '在遊戲裡', 
  fileLabel: '案例檔案已解鎖', 
  
  
  readCase: '看完整案例', 
  throwTo: '丟到', statChain: '最高連擊', record: '新紀錄！', sLabel: 'S 級', sRule: '零失誤，{t} 內完成。', sBest: '你的最佳：{r}，{t}。', sDone: '沒有可以再削的地方了。', sFrom: '離 S 級還差：{x}。', sMiss: '少 {n} 次失誤', sTime: '再快 {n}', sAnd: '、', backlog: '塞車了', backlogBody: '輸送帶滿了。可以用丟的：瞄準遠處的接收環，直接使用。',
  stepOf: '步驟 {a} / {b}', bossTag: '事情不對勁', hidden: '？？？', hiddenLine: '會有事情出錯。一定會。', howTitle: '玩法', howButton: '這一層怎麼玩', mistakeLabel: '什麼算失誤', doneLabel: '怎樣算完成', minutes: '大約 {n} 分鐘', nextUp: '下一層：{f}。',
  note: '現場筆記', noteRead: '再讀一次', noteOf: '現場筆記 {a} / {b}', notesLabel: '找到的現場筆記',
  noGpu: '這個瀏覽器畫不出這個遊戲。', sensLabel: '鏡頭靈敏度',
  briefHead: '{f} · 任務簡報', start: '開始', mistakes: '失誤', handsFullPut: '先把手上的東西放好。',
  filedHead: '案例檔案。想玩這一層，隨時可以回來。', doneClean: '通過，一次失誤都沒有。', doneOk: '通過，撐住了。',
  mapLabelFiled: '這一層對應的真實工作', contractsHere: '這一層在講的契約', contractsAdded: '已收進你的契約活頁夾',
  moreLabel: '延伸閱讀', nextFloor: '下一層：{f}', playAgain: '再玩一次這層',
  doneObj: '這一層完成了。電梯可以回大廳', liftNext: '下一站',
  lobbyObjNext: '搭電梯去{f}', lobbyObjWs: '六層都完成了。電梯裡多了第七個按鈕', lobbyObjAll: '全部通過了。可以重玩任何一層，或到聯絡終端機打聲招呼',
  paletteLabel: '墨色', oncallLabel: '待命模式', oncallOn: '開 · 計時變快', oncallOff: '關',
  bay: {
    rows: [
      ['專案', 'OpenClaw Agent 作業系統'],
      ['時間', '2025 年到現在 · 個人專案'],
      ['我的角色', '專案發起人、系統設計、Agent 維運、自己刻底層架構'],
      ['要解決的問題', '每次換工具或重開，都要重新解釋專案狀態；agent 也常常不照工作流規則走。'],
    ],
    start: ['這是 OpenClaw，我自己每天用來工作的系統。送出去之前，先讀清楚內容。', '有些請求根本不該執行，那些就送到 GUARD。'],
    end: '新的 session，同樣的狀態。沒有人需要重講一次。',
    real: '在 OpenClaw 裡',
    map: [
      ['把每個請求送到 MEMORY、MODEL 或 TOOLS。', 'Profile 路由在不同 agent、gateway、Discord 頻道跟服務商之間都跑得穩。'],
      ['在 GUARD 擋下違反規則的請求。', '每個動作執行前，都會先對照規則檢查一次。'],
      ['重開機後，看每塊碎片連到什麼，把站牌重建回來。', '記憶的 embedding 改用 Graph 方式做，中文語境下的檢索能對準真正相關的專案狀態，而不是靠模糊的相似度。'],
    ],
    file: 'OpenClaw Agent 作業系統',
    body: '讓不穩定的單次對話助手，變成真的能掌控的工作層。換工具不會斷。乖乖照工作流走。壞了自己會救回來。日常聊天就能操作。',
    href: '/zh-tw/project/openclaw-ops/',
    more: [['多租戶滲漏。', '沒有邊界的話，AI 會把 A 的記憶用到 B 的任務上。每個 agent 只能存取被授權的記憶範圍。']],
  },
  fog: {
    toast: ['重新開機', 'Session 沒了，所有站牌也跟著不見。'],
    obj: '讀碎片連到什麼，把它還給對的那台機器', wait: '從輸送帶拿起一塊記憶碎片',
    head: '記憶碎片', hint: '站牌都空白了。看機器在做什麼來認。',
    ok: '這一塊想起來了。', wrong: '看起來很像，但這裡沒有任何東西連到它。',
    nudge: '看機器，不要看站牌。檔案庫是一疊圓盤，閘門有一根橫桿。',
    radio: ['來了，這就是 Context Loss。機器重開，忘了每一站是做什麼的。', '以前就是靠「找看起來像的」才會抓錯。這次跟著連結走。'],
    unknown: '？？？',
    frags: {
      MEMORY: '連到：昨天的 session、上週講好的報告格式、這個 profile 綁的頻道。',
      MODEL: '連到：PR 說明草稿、40 則訊息的摘要、日文版 release note。',
      TOOLS: '連到：那次測試、webhook 的 issue、gateway 健康檢查。',
      GUARD: '連到：沒人核准的合併、沒人通知的重啟。',
    },
  },
  achs: {
    lobby: ['報到', '進入了 The Stack。'],
    first: ['第一次送達', '送出了第一個請求。'],
    guard: ['規則守住了', '擋下一個違反規則的請求。'],
    gate: ['守門人', '一班之內擋下所有違規請求。'],
    walk: ['走遍現場', '四個工作站都去過了。'],
    clean: ['零失誤', '一整班沒有送錯任何請求。'],
    fast: ['三分鐘內', '三分鐘內完成部署艙的一整班。'],
    fog: ['可靠召回', '重開機之後，把記憶圖譜重建起來。'],
    notes: ['連頁邊都讀了', '找到六層樓裡所有的現場筆記。'],
    allS: ['無可挑剔', '六層樓全部拿到 S 級。'],
    curator: ['誰會停下來看', '每張海報都一次掛對。'],
    film: ['眼見為憑', '零失誤完成原型鑄造廠。'],
    onair: ['第 73 分鐘', '一頁都沒交錯，就破了轉播大廳的案子。'],
    zero: ['計費表歸零', '零失誤搬完七條聲線。'],
    handover: ['沒有你也能跑', '零失誤完成現場交接。'],
    mirror: ['鄰居都檢查過', '四個語系一次就成功上線。'],
    stack: ['整座 Stack', '六層樓全部通過。'],
  },
  radio: {
    hello: [
      '無線電測試。我是 Wayne。之後這幾層樓由你接手，我會一層一層帶你走。',
      '每一層都是我真的做過的事，照時間順序排。電梯就在正前方。',
      '趕時間的話，左手邊那扇門是全部內容的文字版。',
    ],
    
    
    lift: {
      roof: '最頂樓。在碰 AI 之前，我是在這裡學會怎麼看東西的。',
      l1: '原型鑄造廠。想法從一頭進去，demo 從另一頭出來。出來的東西，記得檢查。',
      l2: '轉播大廳。台上那幾位是真的有在開台。今晚導播台交給你。',
      l3: '雲端升降井。七條聲線掛在上面的雲端，計費表一直在跑。',
      l4: '部署艙。那是 OpenClaw，我自己每天用來工作的系統。',
      l5: '最底層。這裡沒有實驗室的燈光了，這就是我現在在做的事。',
      ws: '你找到工作坊了。你現在站的這個地方，就是在這裡蓋出來的。',
    },
    after: ['又完成一層。那層的規則，收在電梯旁的活頁夾裡。'],
    all: ['六層都走完了。現在沒有我，你也能把這裡顧好，這就是交接的意思。', '還有一件事：再去看一下電梯。'],
    zip: '拉到頂的時候速度會留著。在開始往下掉之前，先找好下一個圓環。',
    firstOk: '很好，這就是整份工作：對的請求，送到對的系統。',
    firstMiss: '難免的。看一下原因，繼續。',
    firstGuard: '這就是規則守住了。這五條規則，每一條都來自真實事故。',
    
  },
}

export const STRINGS: Record<Lang, Strings> = { en, 'zh-tw': zhTw }

export function detectLang(saved: Lang | undefined): Lang {
  const q = new URLSearchParams(location.search).get('lang')
  if (q === 'en' || q === 'zh-tw') return q
  if (saved) return saved
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-tw' : 'en'
}

export const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '')
