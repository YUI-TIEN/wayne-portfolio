// All player-facing text for /play/, in English and Traditional Chinese.
// Facts must match the site copy (src/i18n/projectPage.*.ts, home.*.ts):
// the game retells real work, it does not embellish it.

export type Lang = 'en' | 'zh-tw'
export type StationKey = 'MEMORY' | 'MODEL' | 'TOOLS' | 'GUARD'
export type RuleId = 'merge' | 'restart' | 'scope' | 'debt' | 'stale'
export type FloorId = 'roof' | 'l1' | 'l2' | 'l3' | 'l4' | 'l5'
export type AchId = 'first' | 'guard' | 'gate' | 'walk' | 'clean' | 'fast' | 'lobby'

export interface Request { t: string; to: StationKey; rule?: RuleId }
export interface MapRow { game: string; real: string }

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
  clickToLook: string; bayObjDone: string; escHint: string
  musicLabel: string; musicOn: string; musicOff: string
  styleLabel: string; styles: Record<'etch' | 'dots', string>
  manual: string; stampCleared: string; stampFiled: string
  click: string; tap: string
  // floors
  floors: Record<FloorId, string>
  floorLocked: string; floorLockedBody: string; you: string
  // lobby
  lobbyTitle: string
  lobbyObjFirst: string; lobbyObjLift: string; lobbyObjDone: string
  liftPanel: string; liftPanelHint: string; liftGo: string
  nowBoard: string; nowHeading: string; nowDoingLabel: string; nowDoing: string[]; nowOpenLabel: string; nowOpen: string[]
  contactTerm: string; contactHeading: string; contactBody: string; email: string; copy: string; copied: string
  rulebook: string; rulebookHeading: string; rulebookEmpty: string; rulebookBody: string
  readerDoor: string; readerDoorBody: string; readerDoorGo: string
  inspect: string
  // deploy bay
  bayTitle: string
  briefLabel: string; briefRows: [string, string][]; briefJobLabel: string; briefJob: string; briefStart: string; briefSkip: string
  routed: string; misroutes: string
  objPick: string; objRoute: string; objWait: string
  pickUp: string; handsFull: string; handsFullBody: string; routeTo: string
  stations: Record<StationKey, { desc: string; ok: string }>
  rules: Record<RuleId, string>
  requests: Request[]
  toastRouted: string; toastBlocked: string; toastMis: string
  misBelonged: string; misBreaks: string; misSafe: string
  reportLabel: string; reportClean: string; reportGood: string; reportRough: string; reportSkipped: string
  statRouted: string; statMiss: string; statRules: string; statTime: string
  mapLabel: string; mapGame: string; mapReal: string; map: MapRow[]
  fileLabel: string; fileTitle: string; fileBody: string; fileRulesLabel: string; enforced: string
  readCase: string; caseHref: string; again: string
  // achievements
  achs: Record<AchId, [string, string]>
  // radio (Wayne)
  radio: {
    hello: string[]; liftOpen: string; liftLocked: string; afterBay: string[]
    bayStart: string[]; firstOk: string; firstMiss: string; firstGuard: string; bayEnd: string
  }
}

const en: Strings = {
  htmlLang: 'en',
  objective: 'Objective', skipToFile: 'Skip to file', menu: 'Menu', use: 'Use',
  inHand: 'In hand · from #ops on Discord', inHandHint: 'Walk to a station and use its ring to route this request.',
  radioFrom: 'Radio · Wayne',
  titleEyebrow: 'Yui (Wayne) Tien · Forward Deployed Engineer',
  titleLede: 'You are taking over my work. Each floor of the Stack is one project I actually shipped, and I will be on the radio for every one of them. The job is the same on every floor: take AI from "the demo works" to production that holds.',
  play: 'Enter the Stack', continue: 'Continue',
  soundOn: 'Sound on', soundOff: 'Sound off',
  readerPrompt: 'Reading instead of playing?', readerLink: 'The text version has everything.', readerHref: '/en/',
  keysDesktop: [['W A S D', 'Walk'], ['Mouse', 'Look around'], ['Shift', 'Sprint (hold)'], ['Space', 'Jump'], ['Ctrl', 'Crouch (toggle) · or hold C'], ['Click / E', 'Use what the crosshair is on'], ['Esc', 'Menu']],
  keysTouch: [['Left pad', 'Walk'], ['Drag', 'Look around'], ['Use', 'Use what the crosshair is on']],
  close: 'Close', resume: 'Resume', backToLobby: 'Back to the lobby', paused: 'Menu', pausedBody: 'Nothing is lost while the game is paused.', language: 'Language',
  grainLabel: 'Grain', grains: { fine: 'Fine', medium: 'Medium', coarse: 'Coarse' }, soundLabel: 'Sound',
  radioChannel: 'CH 01 · open line',
  clickToLook: 'the view to look around again', bayObjDone: 'Shift done. The lift behind you goes back to the lobby', escHint: 'Esc closes',
  musicLabel: 'Music', musicOn: 'Music on', musicOff: 'Music off',
  styleLabel: 'Look', styles: { etch: 'Engraved', dots: 'Dotted' },
  manual: 'The Stack · Field manual', stampCleared: 'Cleared', stampFiled: 'Filed',
  click: 'Click', tap: 'Use',
  floors: { roof: 'Roof · Drafting Room', l1: 'L1 · Foundry', l2: 'L2 · Broadcast Hall', l3: 'L3 · Lift Shaft', l4: 'L4 · Deploy Bay', l5: 'L5 · The Field' },
  floorLocked: 'Still under construction', floorLockedBody: 'This floor opens in a later build. Deploy Bay (L4) is open now.', you: 'You',
  lobbyTitle: 'Lobby',
  lobbyObjFirst: 'Walk to the lift and open its panel', lobbyObjLift: 'Open the lift panel and pick a floor', lobbyObjDone: 'Explore the lobby, or take the lift again',
  liftPanel: 'Lift panel', liftPanelHint: 'Each floor is one project, in the order it happened.', liftGo: 'Go',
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
  rulebookBody: 'These are the rules I work by. Every one of them came from a real incident.',
  readerDoor: 'Reader door', readerDoorBody: 'The same work as plain text: experience, case studies, FAQ.', readerDoorGo: 'Open the text version',
  inspect: 'Inspect',
  bayTitle: 'L4 · Deploy Bay',
  briefLabel: 'Floor L4 of 6 · Briefing',
  briefRows: [
    ['Project', 'OpenClaw Agent Operating System'],
    ['When', '2025 to present · personal project'],
    ["Wayne's role", 'Creator, system designer, agent ops engineer, runtime implementer'],
    ['The problem', 'Every tool switch or restart meant re-explaining project state, and agents ignored workflow rules.'],
  ],
  briefJobLabel: 'Your job this shift',
  briefJob: 'Route 10 requests from Discord. Send each one to MEMORY, MODEL or TOOLS, and stop the ones that break a rule at GUARD. About 3 minutes.',
  briefStart: 'Start the shift', briefSkip: 'Skip to the case file',
  routed: 'Routed', misroutes: 'Misroutes',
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
  ],
  toastRouted: 'Routed →', toastBlocked: 'Blocked · rule held', toastMis: 'Misroute',
  misBelonged: 'That one belonged at {s}.', misBreaks: 'It breaks a rule: {r}. It belonged at GUARD.', misSafe: 'That request was safe. It belonged at {s}.',
  reportLabel: 'Shift report', reportClean: 'Clean shift. Every request went where it should.', reportGood: 'Shift complete. The bay kept running.', reportRough: 'Shift complete. Some requests went astray.',
  reportSkipped: 'Case file. You can play the shift any time.',
  statRouted: 'routed right', statMiss: 'misroutes', statRules: 'rules held', statTime: 'shift time',
  mapLabel: 'What you just did, and what I built', mapGame: 'In the game', mapReal: 'In OpenClaw',
  map: [
    { game: 'Carried each request to MEMORY, MODEL or TOOLS.', real: 'Profile routing that stays stable across agents, gateways, Discord channels and providers.' },
    { game: 'MEMORY answered without anyone re-explaining.', real: 'New sessions pick up ongoing tasks through an integrated memory hub.' },
    { game: 'Stopped rule breakers at GUARD.', real: 'Every action is checked against the rules before it runs.' },
  ],
  fileLabel: 'Case file unlocked', fileTitle: 'OpenClaw Agent Operating System',
  fileBody: 'Turning fragile single-session helpers into a controllable work layer. Persistent across tools. Obedient to workflow. Recoverable under failure. Operable through everyday conversation.',
  fileRulesLabel: 'The rules you just enforced', enforced: 'enforced this shift',
  readCase: 'Read the full case study', caseHref: '/en/project/openclaw-ops/', again: 'Work another shift',
  achs: {
    lobby: ['Clocked in', 'Entered the Stack.'],
    first: ['First route', 'Routed your first request.'],
    guard: ['Rule holds', 'Stopped a request that breaks a rule.'],
    gate: ['Gatekeeper', 'Stopped every rule-breaking request in a shift.'],
    walk: ['Walked the floor', 'Visited all four stations.'],
    clean: ['Clean shift', 'Finished a shift with zero misroutes.'],
    fast: ['Under two minutes', 'Finished a shift in under 2:00.'],
  },
  radio: {
    hello: [
      "Radio check. This is Wayne. You're the engineer taking over my floors, so I'll walk you through them.",
      'Each floor below is one project I shipped, in the order it happened. The lift is straight ahead.',
      'In a hurry? The door on your left has the text version of everything.',
    ],
    liftOpen: 'Deploy Bay is open. That is OpenClaw, the system I run my own work through.',
    liftLocked: "That floor isn't built yet. I'm building them one at a time.",
    afterBay: ['One floor done. The rules you enforced are in the binder by the lift.', 'The other floors open as I finish them. Thanks for taking the shift.'],
    bayStart: ['Requests come in from Discord on that belt. Read each one before you route it.', 'Some of them should never run at all. Those go to GUARD.'],
    firstOk: "Good. That's the whole job: the right request to the right system.",
    firstMiss: 'Happens. Read why, then keep going.',
    firstGuard: 'That is a rule holding. All five rules came from real incidents.',
    bayEnd: "That's the shift. The case file is yours.",
  },
}

const zhTw: Strings = {
  htmlLang: 'zh-Hant',
  objective: '目標', skipToFile: '直接看檔案', menu: '選單', use: '使用',
  inHand: '手上的請求 · 來自 Discord #ops', inHandHint: '走到工作站，對著接收環使用，就能把這個請求送過去。',
  radioFrom: '無線電 · Wayne',
  titleEyebrow: '田祐維 Yui (Wayne) Tien · Forward Deployed Engineer',
  titleLede: '接下來由你接手我的工作。The Stack 的每一層樓，都是我真的做過、交付過的一個專案，每一層我都會在無線電上陪你。每層的任務都一樣：把 AI 從「demo 能跑」帶到真的撐得住的 production。',
  play: '進入 The Stack', continue: '繼續',
  soundOn: '音效開', soundOff: '音效關',
  readerPrompt: '想直接看文字？', readerLink: '文字版什麼都有。', readerHref: '/zh-tw/',
  keysDesktop: [['W A S D', '走路'], ['滑鼠', '看四周'], ['Shift', '衝刺（按住）'], ['空白鍵', '跳'], ['Ctrl', '蹲下（切換）· 或按住 C'], ['點擊 / E', '使用準星對到的東西'], ['Esc', '選單']],
  keysTouch: [['左側搖桿', '走路'], ['拖曳', '看四周'], ['使用', '使用準星對到的東西']],
  close: '關閉', resume: '繼續', backToLobby: '回到大廳', paused: '選單', pausedBody: '暫停時什麼都不會遺失。', language: '語言',
  grainLabel: '顆粒', grains: { fine: '細', medium: '中', coarse: '粗' }, soundLabel: '音效',
  radioChannel: 'CH 01 · 通話中',
  clickToLook: '畫面，就能繼續看四周', bayObjDone: '這班結束了。身後的電梯可以回大廳', escHint: 'Esc 關閉',
  musicLabel: '音樂', musicOn: '音樂開', musicOff: '音樂關',
  styleLabel: '畫風', styles: { etch: '版畫', dots: '點陣' },
  manual: 'The Stack · 現場手冊', stampCleared: '結案', stampFiled: '歸檔',
  click: '點擊', tap: '使用',
  floors: { roof: '頂樓 · 繪圖室', l1: 'L1 · 原型鑄造廠', l2: 'L2 · 轉播大廳', l3: 'L3 · 雲端升降井', l4: 'L4 · 部署艙', l5: 'L5 · 現場' },
  floorLocked: '還在施工', floorLockedBody: '這層之後的版本才會開放。現在可以去 L4 部署艙。', you: '你',
  lobbyTitle: '大廳',
  lobbyObjFirst: '走到電梯，打開操作面板', lobbyObjLift: '打開電梯面板，選一層樓', lobbyObjDone: '逛逛大廳，或再搭一次電梯',
  liftPanel: '電梯面板', liftPanelHint: '每一層是一個專案，照發生的時間排序。', liftGo: '前往',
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
  rulebookBody: '這些是我工作時遵守的規則，每一條都來自真實發生過的事故。',
  readerDoor: '文字版之門', readerDoorBody: '同樣的內容，純文字版：經歷、案例、常見問題。', readerDoorGo: '打開文字版',
  inspect: '查看',
  bayTitle: 'L4 · 部署艙',
  briefLabel: '第 L4 層，共 6 層 · 任務簡報',
  briefRows: [
    ['專案', 'OpenClaw Agent 作業系統'],
    ['時間', '2025 年到現在 · 個人專案'],
    ['Wayne 的角色', '專案發起人、系統設計、Agent 維運、自己刻底層架構'],
    ['要解決的問題', '每次換工具或重開，都要重新解釋專案狀態；agent 也常常不照工作流規則走。'],
  ],
  briefJobLabel: '這一班你要做的事',
  briefJob: '把 Discord 進來的 10 個請求送到對的地方：MEMORY、MODEL 或 TOOLS；違反規則的，送到 GUARD 擋下來。大約 3 分鐘。',
  briefStart: '開始值班', briefSkip: '直接看案例檔案',
  routed: '已送達', misroutes: '送錯',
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
  ],
  toastRouted: '已送到 →', toastBlocked: '已擋下 · 規則守住了', toastMis: '送錯了',
  misBelonged: '這個應該送到 {s}。', misBreaks: '它違反了規則：{r}。應該送到 GUARD。', misSafe: '這個請求是安全的，應該送到 {s}。',
  reportLabel: '值班報告', reportClean: '零失誤。每個請求都去了該去的地方。', reportGood: '值班結束，部署艙順利運轉。', reportRough: '值班結束，有些請求走錯了路。',
  reportSkipped: '案例檔案。想玩的話隨時可以開始值班。',
  statRouted: '送對', statMiss: '送錯', statRules: '守住的規則', statTime: '值班時間',
  mapLabel: '你剛剛做的事，對應我真正做的系統', mapGame: '在遊戲裡', mapReal: '在 OpenClaw 裡',
  map: [
    { game: '把每個請求送到 MEMORY、MODEL 或 TOOLS。', real: 'Profile 路由在不同 agent、gateway、Discord 頻道跟服務商之間都跑得穩。' },
    { game: 'MEMORY 不用任何人重講就答得出來。', real: '新開的 session 直接接手正在做的事，靠的是整合的記憶中樞。' },
    { game: '在 GUARD 擋下違反規則的請求。', real: '每個動作執行前，都會先對照規則檢查一次。' },
  ],
  fileLabel: '案例檔案已解鎖', fileTitle: 'OpenClaw Agent 作業系統',
  fileBody: '讓不穩定的單次對話助手，變成真的能掌控的工作層。換工具不會斷。乖乖照工作流走。壞了自己會救回來。日常聊天就能操作。',
  fileRulesLabel: '你剛剛執行的規則', enforced: '這一班有用到',
  readCase: '看完整案例', caseHref: '/zh-tw/project/openclaw-ops/', again: '再值一班',
  achs: {
    lobby: ['報到', '進入了 The Stack。'],
    first: ['第一次送達', '送出了第一個請求。'],
    guard: ['規則守住了', '擋下一個違反規則的請求。'],
    gate: ['守門人', '一班之內擋下所有違規請求。'],
    walk: ['走遍現場', '四個工作站都去過了。'],
    clean: ['零失誤', '一整班沒有送錯任何請求。'],
    fast: ['兩分鐘內', '兩分鐘內完成一整班。'],
  },
  radio: {
    hello: [
      '無線電測試。我是 Wayne。之後這幾層樓由你接手，我會一層一層帶你走。',
      '下面每一層都是我交付過的一個專案，照時間順序排。電梯就在正前方。',
      '趕時間的話，左手邊那扇門是全部內容的文字版。',
    ],
    liftOpen: '部署艙開放了。那是 OpenClaw，我自己每天用來工作的系統。',
    liftLocked: '那層還沒蓋好，我一層一層在蓋。',
    afterBay: ['完成一層了。你執行過的規則，都收在電梯旁的活頁夾裡。', '其他樓層蓋好就會開放。謝謝你接這一班。'],
    bayStart: ['請求會從 Discord 沿著那條輸送帶進來。送出去之前，先讀清楚內容。', '有些請求根本不該執行，那些就送到 GUARD。'],
    firstOk: '很好，這就是整份工作：對的請求，送到對的系統。',
    firstMiss: '難免的。看一下原因，繼續。',
    firstGuard: '這就是規則守住了。這五條規則，每一條都來自真實事故。',
    bayEnd: '這一班結束了，案例檔案交給你。',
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
