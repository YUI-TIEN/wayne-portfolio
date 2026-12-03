import type { FloorId, Lang } from '../i18n'

// What each floor tells the player about itself: what is at stake, the steps,
// what counts as a mistake, when it is done, and what followed from how it
// went. Rules for this copy: step names are the words the HUD uses; a step's
// line fits in one glance; the boss is never named before it appears.
// Field notes are optional reading found on the floor. They are facts from the
// case studies, so check the site copy before changing one.

export interface Step {
  name: string
  /** One line, shown in the briefing and on the step card. */
  how: string
  /** Said on the radio only if the player has made no progress for a while. */
  hint: string
  boss?: boolean
}
export interface Guide {
  /** Seconds for an S rank. */
  par: number
  why: string
  steps: Step[]
  mistake: string
  done: string
  minutes: string
  /** What followed: no mistakes, a few, many. */
  result: [string, string, string]
  notes: [title: string, body: string][]
}

const en: Record<FloorId, Guide> = {
  roof: {
    par: 60,
    why: 'Nobody owes a poster a second look.',
    steps: [
      { name: 'Catch', how: 'Aim at a poster in the air and click. The glove pulls it in.', hint: 'The big pictures are the posters. White sheets with a few lines are only drafts.' },
      { name: 'Throw', how: 'The card says who it was made for. Aim at that frame and click again.', hint: 'Each frame names an audience. Match it with the card at the bottom of the screen.' },
      { name: 'The wall moves', how: 'The wind has the frames now. Throw when the right one comes past.', hint: 'Let the right frame come towards the middle, keep the crosshair on it, then click.' },
    ],
    mistake: 'A poster in front of people who walk past it.', done: 'All four posters hang, and all four crowds have stopped.', minutes: '1 to 2',
    result: ['Four posters, four crowds, and every one of them stopped.', 'One wall had to be rehung before the doors opened. Nobody noticed but you.', 'You learned each audience by losing it first. That is one way to learn it.'],
    notes: [
      ['Two versions', 'The Fool had a dark poster drawn entirely in line on black, and a light one where only the title and the sun carry colour. Same parts, different weight.'],
      ['Who is staff?', 'Campers wore coral blue, staff wore seaweed green. On site you could tell who to ask without reading anything.'],
      ['Name tags', 'For the joint camp I drew two pixel-art sets of name tags, one for staff and one for campers, each in six colourways.'],
    ],
  },
  l1: {
    par: 300,
    why: 'A hollow demo looks finished right up to the moment someone touches it.',
    steps: [
      { name: 'Take the front off', how: 'Click a machine: the glove tears its front off. Click again: throw it.', hint: 'Aim at the front and click once. Gears turning inside: let it walk. Nothing inside: aim at it and click again.' },
      { name: 'Five lights', how: 'Anything unopened, empty or broken that reaches the hatch costs a light.', hint: 'Work on the machine closest to the hatch first. A plate from a real one still smashes an empty one.' },
      { name: 'Two fronts', how: 'Some of them have a second front that says CHECKED. Tear that off too.', hint: 'CHECKED is only another claim. Keep tearing until you see inside.' },
      { name: 'Rush hour', how: 'Some of them run. One plate goes through a whole line of empties.', hint: 'Stand so that two empties are behind each other, then throw. Plates on the floor can be pulled back.' },
      { name: 'The Should-Work', how: 'Dodge or catch what it throws. When the error log shows, throw it back.', hint: 'Claims that missed you lie on the floor: pull one up. Wait until the doors swing open, then throw at the log.', boss: true },
    ],
    mistake: 'Losing a hatch light: something empty or unopened shipped, a real one broken, or a claim that hit you.', done: 'Four stages through the hatch, and the last machine in pieces.', minutes: '4 to 5',
    result: ['The demo ran, because every part of it had already been seen running.', 'A machine or two got through on a promise. You caught it before the audience did.', 'The demo exists, and so does a pile of things somebody said were finished.'],
    notes: [
      ['The order of work', 'A vague idea goes in. The AI clarifies the scope and lists options. I pick the direction. The AI builds it and shows me the real result, not a description of it.'],
      ['Same day', 'The first version of my portfolio site went from decision to a link you could open in almost a single day.'],
      ['The bottleneck', 'Building was never the only slow part. Making an early idea concrete fast enough to test, explain and sell it was.'],
    ],
  },
  l2: {
    par: 600,
    why: 'She stopped in the middle of a sentence, live. Everyone in the hall knows a piece of why.',
    steps: [
      { name: 'Who was there', how: 'Keys 1 to 4 move through the night. Listen to people, look at things, then open the notebook with N.', hint: 'Anything with a small light over it is worth a click. The four moments are on keys 1 to 4, or on the tape machine.' },
      { name: 'What stopped her', how: 'Fill in page two. It only says how many gaps are wrong, never which.', hint: 'Visit the back room at all four moments. Then ask yourself who was supposed to notice.' },
      { name: 'So it never happens again', how: 'New papers on your desk. Work out where everything belongs, then play the night again.', hint: 'Ask of each thing: is it still the same tomorrow night? Beware of the quote for a bigger room.' },
    ],
    mistake: 'Handing in a page that does not add up.', done: 'Three pages that hold together, and she finishes her sentence.', minutes: '8 to 10',
    result: ['The report had no crossings-out. Minute seventy-three went by like any other.', 'A page or two had to be written again. The last version is the one that counts.', 'You blamed nearly everybody once. In the end it was the room.'],
    notes: [
      ['The hard part', 'Reading a script out loud was never the difficult bit. Generating an agenda that sounded like the character was, and it took many rounds.'],
      ['3000 hours', 'More than 3000 watch hours from real viewers, added up across livestreams, videos and shorts.'],
      ['What broke', 'Persona data and live sessions once sat in one process. An hour into a stream it ran out of memory and the character froze. That failure is where the real architecture started.'],
    ],
  },
  l3: {
    par: 240,
    why: 'Every month those seven voices hang up there costs about NT$90,000.',
    steps: [
      { name: 'Ring to ring', how: 'Click a ring and the glove pulls you there. Take the first voice, then drop it into the port with the same mark.', hint: 'Aim at a glowing ring and click. At the top you are thrown on upwards: aim at the next ring right away.' },
      { name: 'Up and down', how: 'From high up, jump and throw on the way down. Falling does not hurt.', hint: 'Rings wind up the shaft in two spirals. If one is blinking or moving, take the other side.' },
      { name: 'Contract drift', how: 'The ports change places when the siren goes. Look for the mark, not the place.', hint: 'Wait for the siren and the move, then throw: you have about eight seconds before the next one.' },
      { name: 'The last voice', how: 'It is holding the cloud station up. Take it, jump, and throw while you fall.', hint: 'Before you take it, look down and find the port with its mark. Then pull, run off the edge, and throw.', boss: true },
    ],
    mistake: 'A voice in the wrong port, touching a live wire, or the station landing before the last voice does.', done: 'Seven voices run locally and the meter reads zero.', minutes: '3 to 4',
    result: ['Seven voices moved, and the only thing that changed downstream was the bill.', 'Downstream flickered once or twice. You rolled back, and it recovered.', 'It landed in the end. Someone downstream has questions about this afternoon.'],
    notes: [
      ['Not by ear', 'Comparing dozens of models by listening is slow, and you do not judge the thirtieth the way you judged the first.'],
      ['What it costs now', 'With all seven lines running locally, what is left on the bill is electricity.'],
      ['One voice', 'The old stack could only speak Chinese. The same voice line can now be used across several languages.'],
    ],
  },
  l4: {
    par: 300,
    why: 'Every message here makes an agent do something. A few of them must never happen.',
    steps: [
      { name: 'One stop each', how: 'Catch a crate, throw it into the machine it shows. When it comes back, throw it through the ring.', hint: 'The sign on the crate matches the sign over a machine. You can throw from across the room.' },
      { name: 'Two stops', how: 'Crates need several machines now. Read them too: rule breakers go to GUARD.', hint: 'While one machine works, start the next crate. Skipping approval, notice, scope or checks means GUARD.' },
      { name: 'Full load', how: 'Three stops, short tempers, and machines that jam. Hit those.', hint: 'Look at the strip on top: the shortest bar first. A jammed machine needs three hits up close.' },
      { name: 'Context loss', how: 'The bay forgot every sign. Work from what the machines look like.', hint: 'Discs are the archive, the floating core writes, the shelves do things, the barred gate says no.', boss: true },
    ],
    mistake: 'The wrong machine, a rule breaker that runs, a safe one crushed, or a request nobody answered in time.', done: 'Every reply sent, and all four machines remembered.', minutes: '5',
    result: ['Everything went where it belonged, and nothing ran that should not have.', 'A few went astray. Nothing that could not be undone.', 'The floor is running again. The incident log is longer than it was this morning.'],
    notes: [
      ['The interface', 'I manage three to five projects at once from a phone. The place I work is a conversation, not an IDE.'],
      ['Night shift', 'Outside working hours the agents keep going: tasks, schedules, reviewing their own work, planning.'],
      ['The first version', 'Memory first ran on RAG, and it was weak at Chinese. It pulled the wrong passage, and the agent acted on it.'],
    ],
  },
  l5: {
    par: 540,
    why: 'She knows where it creaks. She leaves at six. None of it is written down.',
    steps: [
      { name: 'Go in', how: 'June\'s things carry a bright tag. Every one has a note on it. Remember what they say.', hint: 'The way in is under the lamp, straight ahead from the hut. Try the rooms left and right of the turbine hall first.' },
      { name: 'Get the power back', how: 'Three shutters close off the north. Fuse: workshop. Breaker: control room.', hint: 'The names hang over the doors. M shows the floor plan as far as you have walked it.' },
      { name: 'The far end', how: 'Five things on the table end the night. What you carry makes you slow.', hint: 'Carry two or three, bring them out, go again. Ctrl is silent. A thrown can is not.' },
      { name: 'Hand it over', how: 'Three people, one question each. Give them the thing that answers it.', hint: 'Think of the notes on the tags. One of them answers the question almost word for word.' },
    ],
    mistake: 'Being caught, running out of night, or giving someone the wrong thing.', done: 'Five things on the table, three questions answered, and the lights come on without you.', minutes: '8 to 10',
    result: ['In and out all night, and nothing ever laid a hand on you. They did not even ask for your number.', 'You have met what walks those halls. They have what they need, with a few of your corrections in the margin.', 'You know every corner of that building now, mostly from being carried out of it. Expect one phone call.'],
    notes: [
      ['From the outside', 'No reply, wrong provider, expired sign-in, drifted session: seen from outside, every failure looks the same. Swapping everything out is the tempting move.'],
      ['The twentieth run', 'Anyone can get a good result out of an agent once. The hard part is the twentieth run, on someone else\'s machine, at 2 a.m.'],
      ['Not finished', 'A system only its builder can operate is not finished. It is a dependency.'],
    ],
  },
  ws: {
    par: 100,
    why: 'Four audiences will see this button. From here you can see one of them.',
    steps: [
      { name: 'Declare the scope', how: 'Switch on every language and width this change touches.', hint: 'There are six switches along the front of the console. The dials change all eight screens, so all of them count.' },
      { name: 'Turn the dials', how: 'Find one size and one padding that all eight screens accept.', hint: 'The dials are on the far side of the console. Watch the English phone: it has the longest label and the least room.' },
      { name: 'Ship it', how: 'Everything is green. Pull the lever.', hint: 'The lever is next to the dials.' },
      { name: 'Decide', how: 'Three options, no right answer. Pick the one you want to live with.', hint: 'The three pedestals are behind the console. Any of them ends the floor.' },
    ],
    mistake: 'Shipping with a red check, or with a room nobody was looking at.', done: 'Live in four languages, and one decision made by a person.', minutes: '2',
    result: ['Four languages, one release, and nobody wrote in to complain.', 'One room broke for a minute. You were looking at it when it did.', 'You found out which rooms nobody was watching. Now somebody is.'],
    notes: [
      ['The cursor trail', 'The first screen once had a trail that followed the mouse. I looked at it, it felt empty, and I had it taken out.'],
      ['Nothing changed', 'An agent told me it had fixed the layout. It had, on phones. I was checking on a desktop, where that line does nothing.'],
      ['No template', 'This site started from a blank page. The design goal was that nobody should be able to smell the AI on it.'],
    ],
  },
}

const zh: Record<FloorId, Guide> = {
  roof: {
    par: 60,
    why: '沒有人欠一張海報第二眼。',
    steps: [
      { name: '抓住', how: '瞄準空中的海報點一下，手套會把它吸過來。', hint: '有完整圖案的大張才是海報，只畫了幾條線的白紙是草稿。' },
      { name: '丟出去', how: '卡片寫著它是做給誰的。瞄準那群人的畫框，再點一下。', hint: '每個畫框上面都寫著一群觀眾，跟畫面下方的卡片對起來。' },
      { name: '牆在動', how: '風把畫框也吹動了。等對的那個經過再丟。', hint: '等對的畫框滑到中間，準星跟著它，再點下去。' },
    ],
    mistake: '海報掛到會直接走過去的人面前。', done: '四張海報都掛好，四群人都停下來了。', minutes: '1 到 2',
    result: ['四張海報、四群人，每一群都停下來了。', '開門前有一面牆重掛過，除了你沒人發現。', '每群觀眾你都先失去過一次，才認識他們。這也是一種學法。'],
    notes: [
      ['兩個版本', '「愚者」有兩張海報：深色版全部用線條畫在黑底上，淺色版只讓標題和太陽跳色。同一套元素，輕重不同。'],
      ['誰是工作人員？', '學員穿珊瑚藍，工作人員穿淺藻綠。在現場不用讀任何字，就知道該問誰。'],
      ['名牌', '三系聯合宿營的名牌，我用像素風格畫了工作人員和學員兩套，各有六種配色。'],
    ],
  },
  l1: {
    par: 300,
    why: '空殼 demo 看起來一直都是完成的，直到有人伸手碰它。',
    steps: [
      { name: '扯下面板', how: '點一台機器，手套會扯下它的面板。再點一下，丟出去。', hint: '準星對著正面點一下。裡面有齒輪在轉就放它走；裡面是空的，瞄準它再點一下。' },
      { name: '五盞燈', how: '沒打開的、空的、被你砸壞的，只要一台就滅一盞。', hint: '先處理離出貨口最近的那台。從真貨扯下來的面板，一樣可以拿去砸空殼。' },
      { name: '兩層面板', how: '有些裡面還有一層，寫著「已檢查」。那一層也要扯。', hint: '「已檢查」也只是一句話。一直扯到看見裡面為止。' },
      { name: '趕出貨', how: '有些會用跑的。一片面板可以貫穿一整排空殼。', hint: '站到兩台空殼前後重疊的位置再丟。掉在地上的面板可以吸回來。' },
      { name: '應該可以', how: '閃開或接住它丟的東西。錯誤日誌露出來時，砸回去。', hint: '沒打中你的說詞會掉在地上，吸起來用。等門打開，再朝日誌丟。', boss: true },
    ],
    mistake: '出貨口滅一盞燈：空的或沒打開的出貨了、砸到真的，或被說詞打中。', done: '四個階段都出貨，最後那台散成零件。', minutes: '4 到 5',
    result: ['Demo 順利跑完，因為每個零件都有人親眼看它跑過。', '有一兩台是靠一句話混過去的，你在觀眾發現之前抓到了。', 'Demo 是有了，同時也多了一堆「有人說做完了」的東西。'],
    notes: [
      ['做事的順序', '丟一個模糊的想法進去，AI 先釐清範圍、列出選項，我拍板方向，AI 做完馬上拿真實結果給我看，不是講給我聽。'],
      ['當天', '我的作品集網站第一版，從決定要做到有連結可以點開，幾乎是同一天的事。'],
      ['卡在哪裡', '慢的從來不只是把東西做出來，而是把早期想法變具體，快到還來得及測試、解釋、拿去賣。'],
    ],
  },
  l2: {
    par: 600,
    why: '她在直播中講到一半停住了。大廳裡每個人，都知道原因的一小塊。',
    steps: [
      { name: '誰在現場', how: '按 1 到 4 在那一晚來回。聽人說話、看東西，然後按 N 打開筆記本。', hint: '上方有小亮點的都值得點一下。四個時間點在鍵盤 1 到 4，也可以用桌上的錄影帶機。' },
      { name: '是什麼讓她停住', how: '填完第二頁。它只會說錯了幾格，不會說是哪一格。', hint: '四個時間點都去後面的房間看一次。再想想，本來應該是誰要發現的。' },
      { name: '不要再發生', how: '桌上多了幾張紙。想清楚每樣東西該放哪裡，再把那一晚重播一次。', hint: '每樣東西都問一句：明天晚上它還是一樣的嗎？小心那張加大房間的報價單。' },
    ],
    mistake: '交出一頁兜不起來的報告。', done: '三頁都說得通，而且她把那句話講完了。', minutes: '8 到 10',
    result: ['整份報告沒有一處塗改。第七十三分鐘，就像平常的任何一分鐘。', '有一兩頁重寫過，算數的是最後那一版。', '你幾乎把每個人都怪過一遍，最後發現是房間的問題。'],
    notes: [
      ['真正難的地方', '難的從來不是把腳本念出來，而是生出像角色會講的議程，來回改了非常多輪。'],
      ['3000 小時', '超過 3000 小時的真實觀看時數，是直播、影片和短影音加起來的。'],
      ['壞掉的那次', '人格資料和直播 session 曾經擠在同一個進程裡，播了一個多小時記憶體溢出，角色當場僵住。真正的架構是從那次失敗開始的。'],
    ],
  },
  l3: {
    par: 240,
    why: '那七條聲線掛在上面，一個月大約九萬台幣。',
    steps: [
      { name: '一環接一環', how: '點圓環，手套會把你拉過去。拿到聲線後，丟進同記號的 port。', hint: '瞄準發光的圓環點一下。拉到頂會把你往上拋，馬上瞄下一個。' },
      { name: '上去，跳下來', how: '太高的時候就跳下去，在半空中丟。摔下來不會受傷。', hint: '圓環是兩條螺旋往上。一邊在閃或在移動，就換另一邊。' },
      { name: '合約漂移', how: '警報一響，port 就換位置。認記號，不要認位置。', hint: '等警報響、它們換完再丟，離下一次大約有八秒。' },
      { name: '最後一條聲線', how: '整座雲端站就靠它撐著。拿了就跳，邊掉邊丟。', hint: '拿之前先往下看，找到同記號的 port。然後拿、衝出邊緣、丟。', boss: true },
    ],
    mistake: '丟進錯的 port、碰到帶電的橫桿，或整座站比最後一條聲線先落地。', done: '七條聲線都在本地跑，計費表歸零。', minutes: '3 到 4',
    result: ['七條都搬完了，下游唯一的改變是帳單。', '下游閃了一兩次，你退回去，它就恢復了。', '最後還是降落了。下游有人想問今天下午發生什麼事。'],
    notes: [
      ['不靠耳朵', '幾十個模型用聽的來比，又慢又不一致。聽第三十個的標準，跟聽第一個時已經不一樣了。'],
      ['現在的花費', '七條聲線全部在本地跑，帳單上剩下的只有電費。'],
      ['同一個聲音', '舊的架構只能講中文。現在同一條聲線可以用在好幾種語言。'],
    ],
  },
  l4: {
    par: 300,
    why: '這裡每一則訊息都會讓 agent 去做一件事。其中有幾件，絕對不能發生。',
    steps: [
      { name: '一站就好', how: '接住箱子，丟進它畫的那台機器。吐回來之後，丟回圓環送出去。', hint: '箱子上的符號，跟機器上方的大符號是一樣的。隔著整個房間也能丟。' },
      { name: '兩站', how: '現在一箱要過好幾台。順便讀內容：違規的丟 GUARD。', hint: '一台在跑的時候，先去弄下一箱。想跳過核准、通知、範圍或檢查的，就是 GUARD。' },
      { name: '滿載', how: '三站、沒耐心的客人，還有會卡住的機器。卡住就敲。', hint: '看最上面那排單：時間條最短的先做。卡住的機器要走近敲三下。' },
      { name: '失憶霧', how: '機器重開，站牌全忘了。靠機器的樣子來認。', hint: '圓盤是檔案庫，懸浮的核心會寫東西，架子負責動手，有橫桿的門負責說不。', boss: true },
    ],
    mistake: '送錯機器、讓違規的跑下去、砸掉沒問題的，或讓人等到放棄。', done: '所有回覆送出，四台機器都想起來了。', minutes: '5',
    result: ['每件事都去了該去的地方，不該跑的一件都沒跑。', '有幾件走錯路，但都還救得回來。', '這層又動起來了，只是事故紀錄比早上長了不少。'],
    notes: [
      ['工作介面', '我用手機就能同時管三到五個專案。我工作的地方是一段對話，不是 IDE。'],
      ['夜班', '不在工作時段，agent 還是會繼續：做任務、排程、檢討自己、規劃。'],
      ['第一版', '記憶系統一開始用 RAG，但中文抓得不夠好，常常抓錯段落，agent 就拿著錯的記憶去做事。'],
    ],
  },
  l5: {
    par: 540,
    why: '哪裡會嘎吱響，只有她知道。她六點就走，而這些從來沒寫下來。',
    steps: [
      { name: '走進去', how: '阿春的東西都掛著發亮的標籤，每一樣都有留話。記住上面寫什麼。', hint: '入口就在燈下面，小屋正前方。先看渦輪大廳左右兩邊的房間。' },
      { name: '把電接回來', how: '三道鐵捲門擋住北側。保險絲在工具間，配電箱在控制室。', hint: '房間名字掛在門上方。按 M 可以看你走過的平面圖。' },
      { name: '最裡面', how: '桌上有五樣東西就能結束這一晚。拿得越多，走得越慢。', hint: '一次拿兩三樣，送出來再進去。按住 Ctrl 走路沒有聲音，丟出去的罐子有。' },
      { name: '交出去', how: '三個人，各有一個問題。把能回答的那一樣交給他。', hint: '想想標籤上的話，有一張幾乎就是在回答那個問題。' },
    ],
    mistake: '被抓到、天亮前沒做完，或把東西交錯人。', done: '桌上五樣東西、回答三個問題，然後燈自己亮起來，不需要你。', minutes: '8 到 10',
    result: ['整晚進進出出，沒有東西碰到過你。他們連你的電話都沒要。', '在走廊裡晃的那些東西，你都見過了。他們要的都有了，邊邊還有你的修正。', '那座廠的每個角落你都熟了，大多是被抬出來的時候看到的。等一通電話吧。'],
    notes: [
      ['從外面看', '沒回應、接錯服務商、登入過期、session 跑掉，從外面看全都長一樣。最誘人的做法是整套換掉。'],
      ['第二十次', '讓 agent 給出一次好結果，誰都做得到。難的是第二十次，在別人的機器上，凌晨兩點。'],
      ['還沒做完', '只有做的人才會操作的系統，不算做完，那是一種依賴。'],
    ],
  },
  ws: {
    par: 100,
    why: '四群人會看到這顆按鈕。你站在這裡，只看得到其中一群。',
    steps: [
      { name: '宣告範圍', how: '打開這次改動會碰到的每個語言和寬度。', hint: '控制台正面有六個開關。旋鈕會同時改到八個螢幕，所以每一個都算。' },
      { name: '轉旋鈕', how: '找一組八個螢幕都能接受的字級和內距。', hint: '旋鈕在控制台的另一面。盯著英文手機版：字最長，空間最小。' },
      { name: '上線', how: '全部綠燈了，拉下拉桿。', hint: '拉桿就在旋鈕旁邊。' },
      { name: '拍板', how: '三個選項，沒有標準答案。選你願意留下的那個。', hint: '三個展示台在控制台後面，選哪一個都會過關。' },
    ],
    mistake: '有紅燈還上線，或有房間沒人在看就上線。', done: '四個語言都上線，並由人做了一個決定。', minutes: '2',
    result: ['四種語言、一次上線，沒有人寫信來抱怨。', '有一間壞了一分鐘，它壞的時候你正看著它。', '你找出了哪些房間一直沒有人在看。現在有了。'],
    notes: [
      ['游標軌跡', '首屏原本有個跟著滑鼠跑的軌跡效果。我看了覺得空，就叫它拿掉。'],
      ['看不出差別', 'Agent 說它改好版面了。它是改好了，改的是手機版。我在桌機上看，那一行根本不會生效。'],
      ['沒有範本', '這個網站從空白頁開始。設計目標是：不要讓人聞到 AI 的味道。'],
    ],
  },
}

export const GUIDE: Record<Lang, Record<FloorId, Guide>> = { en, 'zh-tw': zh }
export const NOTES_PER_FLOOR = 3
