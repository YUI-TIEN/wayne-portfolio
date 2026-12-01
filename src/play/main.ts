import './play.css'
import { Game } from './game'
import { loadSave } from './engine/save'
import { detectLang, STRINGS } from './i18n'
import { h, button } from './ui'
import { createLobby } from './floors/lobby'
import { createDeployBay } from './floors/deployBay'

const save = loadSave()
const lang = detectLang(save.lang)
const t = STRINGS[lang]
document.documentElement.lang = t.htmlLang

// Silkscreen has no CJK glyphs; pull a Traditional Chinese face only for zh-tw.
if (lang === 'zh-tw') {
  const l = document.createElement('link')
  l.rel = 'stylesheet'
  l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@500;700;900&family=Noto+Serif+TC:wght@500;700;900&display=swap'
  document.head.append(l)
}

async function boot() {
  // Signs are drawn into canvases once, so wait (briefly) for the pixel font.
  try {
    await Promise.race([
      Promise.all([document.fonts.load('800 78px "Big Shoulders Stencil"'), document.fonts.load('700 24px "Courier Prime"'), document.fonts.load('600 21px "IBM Plex Mono"')]),
      new Promise((r) => setTimeout(r, 1800)),
    ])
  } catch { /* fall back to system fonts */ }

  const canvas = document.getElementById('view') as HTMLCanvasElement
  const game = new Game(canvas, lang, save, { lobby: createLobby, l4: createDeployBay })
  await game.goto('lobby', true)
  game.start()
  titleScreen(game)
}

function titleScreen(game: Game) {
  const title = document.getElementById('title') as HTMLElement
  const keys = document.getElementById('keys') as HTMLElement
  for (const [k, v] of game.input.isTouch ? t.keysTouch : t.keysDesktop) keys.append(h('kbd', {}, k), h('span', {}, v))

  const play = document.getElementById('bPlay') as HTMLButtonElement
  play.textContent = save.heard.length ? t.continue : t.play
  play.addEventListener('click', () => {
    title.hidden = true
    // The title screen drifts the camera around; start the player at the real spawn.
    if (game.floor) game.player.place(...game.floor.spawn)
    game.music.start()
    game.resume()
    game.radioOnce('hello', t.radio.hello)
    game.unlock('lobby')
  })

  const seg = document.getElementById('langSeg') as HTMLElement
  for (const [code, label] of [['en', 'EN'], ['zh-tw', '中文']] as const) {
    const b = button(label, () => { save.lang = code; game.persist(); location.search = '?lang=' + code })
    b.setAttribute('aria-pressed', String(lang === code))
    seg.append(b)
  }

  const sound = document.getElementById('bSound') as HTMLButtonElement
  const paint = () => { sound.textContent = game.sfx.on ? t.soundOn : t.soundOff }
  paint()
  sound.addEventListener('click', () => {
    game.sfx.on = !game.sfx.on; save.sound = game.sfx.on; game.persist(); paint(); game.sfx.ui()
  })
  const music = button(game.music.on ? t.musicOn : t.musicOff, () => {
    game.music.on = !game.music.on; save.music = game.music.on; game.persist()
    music.textContent = game.music.on ? t.musicOn : t.musicOff
  })
  sound.before(music)

  ;(document.getElementById('readerLink') as HTMLAnchorElement).href = t.readerHref
  title.hidden = false
  setTimeout(() => play.focus(), 50)
}

void boot()
