import * as THREE from 'three'
import { CANVAS_STENCIL, CANVAS_TYPE, lambert, marker, wrapText, type Bounds } from '../engine/kit'
import type { Floor, Game } from '../game'
import { h, button } from '../ui'
import { fill, type FloorId } from '../i18n'
import { CONTRACTS, MAIN_FLOORS, allCleared, nextFloor } from './contracts'
import { GUIDE, NOTES_PER_FLOOR } from './guide'
import { clock as runTime } from './mission'

// The hub: a double-height hall lit by low sun through three tall windows.
// Everything a hurried visitor needs is one interaction away: the lift
// (floors = projects), the Now board, the contact terminal, the contract
// binder (How I Work) and a door to the text site.

const H = 9
const WINDOWS = [-6, 0, 6]

export function createLobby(g: Game): Floor {
  const { kit, t } = g
  const m = kit.mat
  const bounds: Bounds = { x0: -10, x1: 10, z0: -9, z1: 9 }
  kit.scene.fog = new THREE.Fog(0x000000, 14, 40)
  kit.room(bounds, H, [10, 9], { openFront: true, openBack: true })
  // z0 reaches into the lift car; the back wall and car walls are colliders.
  const walk: Bounds = { x0: -9.6, x1: 9.6, z0: -11.6, z1: 8.6 }

  // --- Front wall with three tall windows (behind the spawn point) ---
  const sill = 1.0, head = 7.4, ww = 2.6, fz = 9.2
  const piers: [number, number][] = [[-10, -7.3], [-4.7, -1.3], [1.3, 4.7], [7.3, 10]]
  for (const [a, b] of piers) kit.box(b - a, H, 0.4, (a + b) / 2, H / 2, fz, m.wall)
  for (const x of WINDOWS) {
    kit.box(ww, sill, 0.4, x, sill / 2, fz, m.wall)
    kit.box(ww, H - head, 0.4, x, (H + head) / 2, fz, m.wall)
    kit.box(ww + 0.3, 0.14, 0.7, x, sill, fz - 0.1, m.metal)
    // Mullions: one vertical, two transoms — these are what draw the shadows on the floor.
    kit.box(0.12, head - sill, 0.16, x, (head + sill) / 2, fz, m.dark)
    for (const y of [3.1, 5.3]) kit.box(ww, 0.12, 0.16, x, y, fz, m.dark)
    for (const dx of [-ww / 2, ww / 2]) kit.box(0.14, head - sill, 0.3, x + dx, (head + sill) / 2, fz, m.dark)
  }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }))
  sky.position.set(0, 6, 16); sky.rotation.y = Math.PI; kit.scene.add(sky)

  // Low sun from outside the windows, the only light that casts the window pattern.
  const sun = new THREE.DirectionalLight(0xffffff, 2.6)
  sun.position.set(6, 15, 30); sun.target.position.set(0, 0, -2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 })
  sun.shadow.bias = -0.0008
  kit.scene.add(sun, sun.target)
  const sunDir = sun.target.position.clone().sub(sun.position).normalize()
  for (const x of WINDOWS) kit.shaft(new THREE.Vector3(x, (sill + head) / 2, fz), sunDir, ww - 0.2, head - sill - 0.4, 22, 0.05)
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.28))
  const dust = kit.dust({ x0: -8, x1: 8, y0: 0.4, y1: 7.5, z0: -2, z1: 8.6 })

  // --- Mezzanines along both side walls ---
  for (const side of [-1, 1]) {
    const x = side * 8.9
    kit.box(2.2, 0.3, 18, x, 4.4, 0, m.mid)
    kit.box(2.2, 0.5, 0.2, x, 4.05, -8.9, m.dark)
    kit.railing(side * 7.85, -8.8, side * 7.85, 8.8, 4.55)
    for (const z of [-6, -1, 4]) { kit.box(0.4, 4.25, 0.4, side * 7.95, 2.12, z, m.metal, true) }
    // Archive shelving up on the mezzanine, read as silhouettes against the walls.
    for (const z of [-7.5, -4.5, 0.5, 3.5, 6.8]) {
      kit.box(1.0, 2.4, 1.6, side * 9.45, 5.75, z, m.dark)
      for (const y of [5.0, 5.8, 6.6]) kit.box(1.02, 0.06, 1.62, side * 9.45, y, z, m.metal)
    }
  }

  // --- Floor inlay: concentric squares at the centre of the hall ---
  for (const [s, c] of [[9, 0x3e3e3e], [7.4, 0x8e8e8e], [5.6, 0x3e3e3e], [2.4, 0xa8a8a8]] as const) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(s / 2 - 0.14, s / 2, 4, 1), lambert(c))
    ring.rotation.set(-Math.PI / 2, 0, Math.PI / 4); ring.position.set(0, 0.012, 0.5); ring.receiveShadow = true
    kit.scene.add(ring)
  }

  // --- Reception desk, facing the spawn point ---
  const dx = -3.4, dz = 1.4
  kit.box(3.6, 1.05, 0.9, dx, 0.52, dz, m.mid, true)
  kit.box(3.9, 0.08, 1.15, dx, 1.09, dz, m.metal)
  for (let i = 0; i < 9; i++) kit.box(0.08, 0.9, 0.05, dx - 1.6 + i * 0.4, 0.5, dz + 0.47, m.dark)
  kit.box(0.9, 1.05, 2.0, dx - 1.35, 0.52, dz - 1.4, m.mid, true)
  kit.cyl(0.04, 0.04, 0.6, dx + 1.3, 1.4, dz - 0.2, m.metal, 6)
  kit.cyl(0.05, 0.22, 0.22, dx + 1.3, 1.75, dz - 0.2, m.metal, 10)
  kit.box(0.7, 0.45, 0.06, dx - 0.4, 1.36, dz - 0.25, m.bright)
  const plate = kit.sign('YUI TIEN', 'forward deployed engineer', 2.6); plate.position.set(dx, 1.62, dz + 0.6)
  plate.scale.setScalar(0.55)

  // --- Benches under the windows and plants ---
  for (const x of [-6, 6]) {
    kit.box(2.4, 0.1, 0.6, x, 0.48, 7.6, m.metal, true)
    for (const ox of [-1, 1]) kit.box(0.08, 0.45, 0.5, x + ox, 0.22, 7.6, m.dark)
  }
  for (const [x, z] of [[-6.9, -7.6], [6.9, -7.6], [-3.0, 7.9], [3.0, 7.9]] as const) kit.plant(x, z, 1.1)

  // --- Pendant lamps over the centre line ---
  const pendants: THREE.Group[] = []
  for (const z of [-4.5, 0.5, 5]) {
    const p = new THREE.Group(); p.position.set(0, H, z); kit.scene.add(p)
    kit.cyl(0.012, 0.012, 2.6, 0, -1.3, 0, m.dark, 4, p)
    const shade = kit.cyl(0.08, 0.55, 0.45, 0, -2.8, 0, m.metal, 16, p)
    shade.castShadow = false
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), m.bright); bulb.position.y = -3.05; p.add(bulb)
    const l = new THREE.PointLight(0xffffff, 3.2, 9, 1.2); l.position.y = -3.2; p.add(l)
    pendants.push(p)
  }

  // --- Lift (back wall): doorway, sliding doors, a car behind them ---
  const bz = -9.2
  kit.box(7.9, H, 0.4, -6.05, H / 2, bz, m.wall, true)
  kit.box(7.9, H, 0.4, 6.05, H / 2, bz, m.wall, true)
  kit.box(4.2, H - 4.2, 0.4, 0, (H + 4.2) / 2, bz, m.wall)
  kit.box(4.6, 0.4, 0.6, 0, 4.2, bz + 0.1, m.metal)
  for (const sx of [-1, 1]) kit.box(0.4, 4.2, 0.6, sx * 2.1, 2.1, bz + 0.1, m.metal, true)
  // The car: a small lit room that shows when the doors part.
  kit.box(3.8, 0.1, 2.4, 0, 0.05, bz - 1.4, m.mid)
  kit.box(3.8, 4, 0.2, 0, 2, bz - 2.6, lambert(0x8a8a8a), true)
  for (const sx of [-1, 1]) kit.box(0.2, 4, 2.4, sx * 1.9, 2, bz - 1.4, lambert(0x7a7a7a), true)
  kit.box(3.8, 0.1, 2.4, 0, 4.05, bz - 1.4, m.dark)
  kit.box(2.6, 0.05, 0.3, 0, 3.98, bz - 1.4, m.bright)
  kit.box(3.4, 0.06, 0.08, 0, 1.0, bz - 2.45, m.metal)
  const carLight = new THREE.PointLight(0xffffff, 3, 4, 1.2); carLight.position.set(0, 3.4, bz - 1.4); kit.scene.add(carLight)
  const doorMat = lambert(0xbdbdbd)
  // Doors sit inside the wall's thickness and slide into it, so they never cover the call panel.
  const doors = [-1, 1].map((sx) => kit.box(1.9, 4.0, 0.12, sx * 0.95, 2, bz, doorMat))
  // Doorway collider: solid while the doors are shut, switched off once they are open.
  const doorway = { x0: -2.1, x1: 2.1, z0: bz - 0.1, z1: bz + 0.2 }
  kit.colliders.push(doorway)
  kit.sign('LIFT', 'six floors · six projects', 3.4).position.set(0, 5.35, bz + 0.25)
  // Floor indicator lamps: lit when that floor is cleared.
  const lamps = MAIN_FLOORS.map((f, i) => ({ f, b: kit.box(0.34, 0.2, 0.06, -1.5 + i * 0.6, 4.62, bz + 0.42, g.save.cleared.includes(f) ? m.bright : m.off) }))
  // Clock above the lift on Taipei time.
  const clock = kit.screen(1.8, 1.8, [256, 256], (c) => drawClock(c), 1)
  clock.mesh.position.set(0, 7.25, bz + 0.25)
  kit.box(2.1, 2.1, 0.12, 0, 7.25, bz + 0.18, m.dark)
  // Key light on the lift so it reads as the place to go.
  kit.spot({ x: 0, y: 8.6, z: -4.5 }, { x: 0, y: 1.5, z: -9 }, 26, 0.5)
  // Call panel
  kit.box(0.5, 0.8, 0.12, 2.9, 1.45, bz + 0.25, m.dark)
  const btn = kit.box(0.2, 0.2, 0.08, 2.9, 1.55, bz + 0.33, m.bright)
  const panelMarker = marker(kit.scene)
  kit.hitbox(1.4, 2.2, 1.2, { label: () => `[${g.verb}] ${t.liftPanel}`, peek: () => t.liftPanelHint, use: () => openLift() }).position.set(2.9, 1.4, bz + 0.8)
  kit.hitbox(4, 4, 1, { label: () => `[${g.verb}] ${t.liftPanel}`, use: () => openLift() }).position.set(0, 2, bz + 0.6)

  let liftSheet = false, riding = false, inCar = false
  function openLift() {
    if (g.mode === 'sheet') return
    liftSheet = true
    g.sfx.ui()
    if (!g.save.heard.includes('liftUsed')) { g.save.heard.push('liftUsed'); g.persist() }
    g.showSheet((root) => {
      const list = h('div', { class: 'actions', style: 'flex-direction:column;align-items:stretch' })
      const next = nextFloor(g.save.cleared)
      // The workshop's button appears once the six floors are done.
      const stops: FloorId[] = allCleared(g.save.cleared) ? [...MAIN_FLOORS, 'ws'] : MAIN_FLOORS
      for (const f of stops) {
        const b = button(`${t.floors[f]}${g.save.best[f] ? `  ✓ ${g.save.best[f].rank} · ${runTime(g.save.best[f].time)}` : g.save.cleared.includes(f) ? '  ✓' : ''}${f === next ? '  · ' + t.liftNext : ''}`, () => {
          g.ui.sheet(null)
          g.sfx.lift()
          riding = true
          void g.goto(f).then(() => g.ui.say([t.radio.lift[f]]))
        }, f === next ? 'primary' : '')
        b.style.textAlign = 'left'
        list.append(b)
      }
      root.append(
        h('span', { class: 'label' }, t.liftPanel),
        h('h2', {}, 'THE STACK'),
        h('p', {}, t.liftPanelHint),
        list,
        h('div', { class: 'actions' }, button(t.close, () => g.resume())),
      )
    })
  }

  // --- Now board (left wall, under the mezzanine) ---
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9), new THREE.MeshBasicMaterial({ map: boardTexture(t.nowHeading.toUpperCase(), t.nowDoing), fog: false }))
  nb.position.set(-9.75, 2.3, -3.2); nb.rotation.y = Math.PI / 2; kit.scene.add(nb)
  kit.box(0.12, 3.2, 4.9, -9.85, 2.3, -3.2, m.dark)
  kit.spot({ x: -6.5, y: 4.1, z: -3.2 }, { x: -9.8, y: 2.2, z: -3.2 }, 10, 0.55, false, 8)
  kit.hitbox(1.2, 3.2, 4.8, {
    label: () => `[${g.verb}] ${t.nowBoard}`,
    use: () => g.showSheet((root) => root.append(
      h('span', { class: 'label' }, t.nowBoard),
      h('h2', {}, t.nowHeading),
      h('h3', {}, t.nowDoingLabel),
      h('ul', { class: 'list' }, ...t.nowDoing.map((d) => h('li', {}, d))),
      h('h3', {}, t.nowOpenLabel),
      h('ul', { class: 'list' }, ...t.nowOpen.map((d) => h('li', {}, d))),
      h('div', { class: 'actions' }, button(t.close, () => g.resume(), 'primary')),
    )),
  }).position.set(-9.2, 2.3, -3.2)

  // --- Reader door (left wall, by the windows) ---
  kit.box(0.3, 3.4, 0.3, -9.85, 1.7, 4.4, m.metal)
  kit.box(0.3, 3.4, 0.3, -9.85, 1.7, 6.6, m.metal)
  kit.box(0.3, 0.3, 2.5, -9.85, 3.4, 5.5, m.metal)
  kit.box(0.08, 3.2, 1.9, -9.95, 1.6, 5.5, m.dark)
  kit.box(0.1, 0.1, 0.4, -9.85, 1.5, 6.1, m.metal)
  const rs = kit.sign('READER', 'the text version', 2.2); rs.position.set(-9.7, 3.95, 5.5); rs.rotation.y = Math.PI / 2
  kit.hitbox(1.2, 3.4, 2.4, {
    label: () => `[${g.verb}] ${t.readerDoor}`,
    peek: () => t.readerDoorBody,
    use: () => g.showSheet((root) => root.append(
      h('span', { class: 'label' }, t.readerDoor),
      h('h2', {}, t.readerDoorGo),
      h('p', {}, t.readerDoorBody),
      h('div', { class: 'actions' }, h('a', { href: t.readerHref }, h('button', { type: 'button', class: 'primary', tabindex: '-1' }, t.readerDoorGo)), button(t.close, () => g.resume())),
    )),
  }).position.set(-9.3, 1.7, 5.5)

  // --- Contact terminal (right wall, under the mezzanine) ---
  kit.box(1.0, 1.0, 2.4, 9.3, 0.5, -2.2, m.dark, true)
  kit.box(0.12, 1.2, 1.7, 9.6, 1.75, -2.2, m.metal)
  const screen = kit.box(0.04, 1.0, 1.5, 9.52, 1.75, -2.2, m.bright)
  kit.box(0.5, 0.06, 1.1, 9.1, 1.03, -2.2, m.metal)
  const cs = kit.sign('CONTACT', 'email · linkedin · github', 2.6); cs.position.set(9.75, 3.3, -2.2); cs.rotation.y = -Math.PI / 2
  kit.spot({ x: 6.5, y: 4.1, z: -2.2 }, { x: 9.6, y: 1.2, z: -2.2 }, 9, 0.55, false, 8)
  kit.hitbox(1.6, 2.4, 2.4, {
    label: () => `[${g.verb}] ${t.contactTerm}`,
    use: () => g.showSheet((root) => {
      const mail = h('p', { class: 'big' }, t.email)
      const copy = button(t.copy, () => {
        navigator.clipboard?.writeText(t.email).then(() => { copy.textContent = t.copied }, () => selectText(mail))
      })
      root.append(
        h('span', { class: 'label' }, t.contactTerm),
        h('h2', {}, t.contactHeading),
        h('p', {}, t.contactBody),
        mail,
        h('div', { class: 'actions' },
          copy,
          h('a', { href: 'mailto:' + t.email }, 'Email'),
          h('a', { href: 'https://www.linkedin.com/in/yui-tien/', target: '_blank', rel: 'noopener noreferrer' }, 'LinkedIn'),
          h('a', { href: 'https://github.com/YUI-TIEN', target: '_blank', rel: 'noopener noreferrer' }, 'GitHub'),
        ),
        h('div', { class: 'actions' }, button(t.close, () => g.resume(), 'primary')),
      )
    }),
  }).position.set(8.7, 1.3, -2.2)

  // --- Contract binder on a lectern (right, near the lift) ---
  kit.box(0.8, 1.1, 0.8, 5.4, 0.55, -6.2, m.mid, true)
  kit.box(0.7, 0.14, 0.9, 5.4, 1.2, -6.2, m.metal).rotation.x = -0.25
  const binder: FloorId[] = allCleared(g.save.cleared) ? [...MAIN_FLOORS, 'ws'] : MAIN_FLOORS
  const total = binder.reduce((n, f) => n + CONTRACTS[f].length, 0)
  const bs = kit.sign('CONTRACTS', 'how i work', 2.2); bs.position.set(5.4, 2.7, -6.2); bs.rotation.y = -Math.PI / 6
  kit.spot({ x: 5.4, y: 6.5, z: -4.5 }, { x: 5.4, y: 1, z: -6.2 }, 12, 0.32, true, 10)
  kit.hitbox(1.4, 2.2, 1.4, {
    label: () => `[${g.verb}] ${t.rulebook}`,
    peek: () => `${g.save.rules.length} / ${total}`,
    use: () => g.showSheet((root) => {
      const got = g.save.rules
      root.append(
        h('span', { class: 'label' }, t.rulebook),
        h('h2', {}, t.rulebookHeading),
        h('p', {}, got.length ? t.rulebookBody : t.rulebookEmpty),
        ...binder.flatMap((f) => [
          h('h3', {}, t.floors[f]),
          h('ul', { class: 'list' }, ...CONTRACTS[f].map((c) => got.includes(c.id) ? h('li', {}, c.text[g.lang]) : h('li', { class: 'off' }, '???'))),
        ]),
        h('div', { class: 'file' },
          h('h2', {}, `${t.notesLabel} ${g.save.notes.length}/${binder.length * NOTES_PER_FLOOR}`),
          ...binder.flatMap((f) => GUIDE[g.lang][f].notes.filter((_, i) => g.save.notes.includes(`${f}-${i}`)).map(([head, body]) => h('p', {}, h('strong', {}, head + '. '), body)))),
        h('div', { class: 'actions' }, button(t.close, () => g.resume(), 'primary')),
      )
    }),
  }).position.set(5.4, 1, -6.2)

  let doorOpen = 0
  return {
    id: 'lobby',
    title: t.lobbyTitle,
    music: 'lobby',
    bounds: walk,
    spawn: [0, 6.2, 0],
    enter() {
      if (allCleared(g.save.cleared)) g.radioOnce('all', t.radio.all)
      else if (g.save.cleared.length) g.radioOnce('after' + g.save.cleared.length, t.radio.after)
    },
    update(dt, time) {
      btn.material = Math.sin(time * 4) > 0 ? m.bright : m.off
      screen.scale.y = 0.96 + Math.sin(time * 30) * 0.02
      for (const l of lamps) if (g.save.cleared.includes(l.f)) l.b.material = m.bright
      clock.update(dt, time)
      dust(dt, time)
      if (!g.reduceMotion) pendants.forEach((p, i) => { p.rotation.z = Math.sin(time * 0.6 + i) * 0.012; p.rotation.x = Math.cos(time * 0.5 + i * 2) * 0.01 })
      // Lift doors: open when you walk up or stand in the car, or while the lift panel is open;
      // they shut once you have picked a floor (the ride).
      if (liftSheet && g.mode !== 'sheet') liftSheet = false
      const p = g.player.pos
      const near = Math.hypot(p.x, p.z - bz) < 5.2 || (liftSheet && g.mode === 'sheet')
      doorOpen += ((near && !riding ? 1 : 0) - doorOpen) * Math.min(1, dt * (riding ? 6 : 3))
      doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.95 + doorOpen * 1.9) })
      const passable = doorOpen > 0.85
      doorway.x0 = passable ? 999 : -2.1
      doorway.x1 = passable ? 999 : 2.1
      // Stepping into the car opens the floor panel; it re-arms once you step back out.
      const insideCar = p.z < bz - 0.7 && Math.abs(p.x) < 1.7
      if (insideCar && !inCar && g.mode === 'play') openLift()
      inCar = insideCar
      const first = !g.save.heard.includes('liftUsed')
      panelMarker.visible = first
      if (first) panelMarker.position.set(2.9, 2.35 + (g.reduceMotion ? 0 : Math.sin(time * 4) * 0.08), bz + 0.5)
      panelMarker.rotation.y += dt * 2
    },
    objective() {
      if (!g.save.heard.includes('liftUsed')) return t.lobbyObjFirst
      const next = nextFloor(g.save.cleared)
      if (!next) return t.lobbyObjAll
      return next === 'ws' ? t.lobbyObjWs : fill(t.lobbyObjNext, { f: t.floors[next].split(' · ')[1] })
    },
  }
}

function selectText(el: HTMLElement) {
  const r = document.createRange(); r.selectNodeContents(el)
  const s = getSelection(); s?.removeAllRanges(); s?.addRange(r)
}

/** Analogue clock face on Taipei time, white on black. */
function drawClock(g: CanvasRenderingContext2D) {
  const now = new Date()
  const tpe = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000)
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#fff'; g.lineWidth = 8
  g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    g.lineWidth = i % 3 === 0 ? 8 : 4
    g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); g.stroke()
  }
  const hand = (frac: number, len: number, w: number) => {
    const a = frac * Math.PI * 2
    g.lineWidth = w; g.lineCap = 'square'
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); g.stroke()
  }
  const hr = tpe.getHours() % 12, mi = tpe.getMinutes(), se = tpe.getSeconds()
  hand((hr + mi / 60) / 12, 56, 10)
  hand((mi + se / 60) / 60, 84, 6)
  hand(se / 60, 92, 2)
  g.fillStyle = '#fff'; g.font = '700 22px "Courier Prime", monospace'; g.textAlign = 'center'; g.fillText('TPE', 128, 178)
}

/** Wall board with a heading and wrapped bullet lines (white on black, the render keeps it crisp). */
function boardTexture(title: string, lines: string[]) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 400
  const g = c.getContext('2d')
  if (g) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 640, 400)
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, 630, 390)
    g.lineWidth = 2; g.strokeRect(14, 14, 612, 372)
    g.fillStyle = '#fff'
    g.font = `800 46px ${CANVAS_STENCIL}`; g.fillText('NOW', 32, 66)
    g.font = `700 18px ${CANVAS_TYPE}`; g.fillText(title.slice(0, 40), 130, 62)
    g.fillRect(32, 80, 576, 2)
    g.font = `700 21px ${CANVAS_TYPE}`
    let y = 118
    for (const line of lines) {
      for (const [i, row] of wrapText(g, line, 556).entries()) {
        if (y > 380) break
        g.fillText((i === 0 ? '■ ' : '  ') + row, 32, y); y += 28
      }
      y += 10
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter
  return tex
}
