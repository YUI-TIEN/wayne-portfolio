import * as THREE from 'three'
import { lambert, marker, Sparks, type Bounds } from '../engine/kit'
import type { Floor, Game } from '../game'
import { fill, type Request, type StationKey } from '../i18n'
import { Mission } from './mission'
import { exitLift, shuffle, fieldNotes } from './common'

// L4 · Deploy Bay — OpenClaw. Requests arrive from Discord on the intake
// belt; the player carries each one to MEMORY, MODEL or TOOLS, and stops
// rule-breakers at GUARD. GUARD enforces OpenClaw's five real rules.
// Boss: context loss. The bay reboots, every sign goes blank, and the player
// rebuilds recall from fragments that say what they are linked to.

const SHIFT = 12
const BELT = 6
const LAYOUT: Record<StationKey, { x: number; z: number }> = {
  MEMORY: { x: -8, z: -4 }, MODEL: { x: 8, z: -4 }, TOOLS: { x: -8, z: 5 }, GUARD: { x: 8, z: 5 },
}
const SUBTITLE: Record<StationKey, string> = {
  MEMORY: 'governed recall', MODEL: 'language work', TOOLS: 'real actions', GUARD: 'rule gate',
}

interface Packet { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; hit: THREE.Mesh; req: Request; phase: number }
interface Station {
  key: StationKey; sign: THREE.Mesh; known: boolean; recv: THREE.Mesh; ringMat: THREE.MeshLambertMaterial; light: THREE.SpotLight
  pathMat: THREE.MeshBasicMaterial; face: number; anim: number; path: number; marker: THREE.Mesh; recvPos: THREE.Vector3
  discs?: THREE.Mesh[]; core?: THREE.Mesh; orbit?: THREE.Mesh; arm?: THREE.Group; elbow?: THREE.Group; bar?: THREE.Mesh; cage?: THREE.LineSegments
}

export function createDeployBay(g: Game): Floor {
  const { kit, t } = g
  const m = kit.mat
  const bounds: Bounds = { x0: -13.5 + 1.2, x1: 13.5 - 1.2, z0: -12.5 + 0.2, z1: 11.5 - 0.2 }
  kit.room({ x0: -13.5, x1: 13.5, z0: -12.5, z1: 11.5 }, 7, [14, 12])
  const sparks = new Sparks(kit.scene)

  // Beams, pillars, cable trays
  for (let z = -10.5; z < 11.5; z += 4) {
    kit.box(27, 0.45, 0.35, 0, 6.7, z, m.mid)
    kit.box(0.6, 7, 0.6, -13.2, 3.5, z, m.mid)
    kit.box(0.6, 7, 0.6, 13.2, 3.5, z, m.mid)
  }
  kit.box(0.5, 0.12, 24, -3.5, 5.9, -0.5, m.metal)
  kit.box(0.5, 0.12, 24, 3.5, 5.9, -0.5, m.metal)

  // Server racks with blinking LEDs
  const leds: { mesh: THREE.Mesh; next: number }[] = []
  const ledGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06)
  for (const side of [-1, 1]) {
    for (const z of [-10.5, -8.8, -1.2, 0.5, 8.4, 10.1]) {
      const x = side * 12.6
      kit.box(1.1, 2.6, 1.5, x, 1.3, z, m.dark, true)
      for (let i = 0; i < 9; i++) {
        const led = new THREE.Mesh(ledGeo, m.off)
        led.position.set(x - side * 0.56, 0.5 + i * 0.22, z - 0.5 + (i % 3) * 0.5)
        kit.scene.add(led); leds.push({ mesh: led, next: Math.random() * 3 })
      }
    }
  }

  // Intake: Discord relay portal and conveyor
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 10, 40), m.metal)
  ring.position.set(0, 2.5, -11.6); kit.scene.add(ring)
  const portalMat = new THREE.MeshBasicMaterial({ color: 0x555555, fog: false })
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), portalMat)
  portal.position.set(0, 2.5, -11.7); kit.scene.add(portal)
  kit.box(4.4, 0.8, 0.8, 0, 0.4, -11.6, m.mid)
  const beltC = document.createElement('canvas'); beltC.width = 32; beltC.height = 64
  const bg = beltC.getContext('2d')
  if (bg) { bg.fillStyle = '#8c8c8c'; bg.fillRect(0, 0, 32, 64); bg.fillStyle = '#2c2c2c'; bg.fillRect(0, 0, 32, 14) }
  const beltTex = new THREE.CanvasTexture(beltC); beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(1, 8)
  kit.box(1.6, 0.9, 7.4, 0, 0.45, -7.6, m.dark, true)
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 7.4), lambert(0xffffff, { map: beltTex }))
  beltTop.rotation.x = -Math.PI / 2; beltTop.position.set(0, 0.91, -7.6); kit.scene.add(beltTop)
  kit.sign('INTAKE', '#ops · discord relay', 4.2).position.set(0, 5.2, -12.25)
  const intakeLight = new THREE.PointLight(0xffffff, 18, 16, 1); intakeLight.position.set(0, 3.2, -9); kit.scene.add(intakeLight)

  // --- Lighting: low ambient, shadow-casting work lights. Light pools on a dark floor read best in 1-bit. ---
  kit.scene.add(new THREE.HemisphereLight(0xffffff, 0x181818, 0.26))
  g.lamp.intensity = 2.2
  for (const z of [-7, 0.5]) {
    kit.spot({ x: 0, y: 6.75, z }, { x: 0, y: 0, z }, 34, 0.62)
    kit.box(1.4, 0.1, 1.4, 0, 6.82, z, m.bright)
    kit.cyl(0.2, 0.75, 0.35, 0, 6.6, z, m.dark, 12).castShadow = false
  }
  // Ceiling fan under the centre light: its blades sweep shadows across the floor.
  const fan = new THREE.Group(); fan.position.set(0, 5.75, 0.5); kit.scene.add(fan)
  kit.cyl(0.03, 0.03, 0.9, 0, 0.45, 0, m.dark, 6, fan)
  kit.cyl(0.18, 0.18, 0.18, 0, 0, 0, m.dark, 10, fan)
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = (i / 4) * Math.PI * 2; fan.add(arm)
    kit.box(1.5, 0.03, 0.26, 0.85, -0.02, 0, m.mid, false, arm).rotation.x = 0.18
  }

  // --- Catwalks along both side walls, with railings and supports ---
  for (const side of [-1, 1]) {
    const x = side * 12.65
    kit.box(1.7, 0.12, 23, x, 4.3, -0.5, m.metal)
    for (let z = -11.5; z <= 10.5; z += 0.5) kit.box(1.7, 0.05, 0.06, x, 4.37, z, m.dark)
    kit.railing(side * 11.8, -11.8, side * 11.8, 10.8, 4.36)
    for (const z of [-7, -3, 2, 6.5]) kit.box(0.14, 4.3, 0.14, side * 11.85, 2.15, z, m.metal)
    // Pipes on the wall above the catwalk, and a vertical drop.
    for (const y of [5.4, 5.9]) { const p = kit.cyl(0.12, 0.12, 23, side * 13.3, y, -0.5, m.mid, 10); p.rotation.x = Math.PI / 2 }
    kit.cyl(0.1, 0.1, 5.9, side * 13.3, 2.95, 9.6, m.mid, 10)
    for (const z of [-9, -2, 5]) kit.box(0.4, 0.4, 0.3, side * 13.2, 5.65, z, m.dark)
  }

  // --- Back wall: log monitors either side of the intake ---
  const LOG = [
    '[gateway] profile wayne-ops bound -> #ops', '[memory] recall report-format v3  ok', '[route] request -> MEMORY',
    '[guard] merge without approval  BLOCKED', '[tools] npm test  42 passed', '[model] draft PR description  done',
    '[memory] session resumed from 2026-11-30', '[guard] gateway restart w/o notice  BLOCKED', '[route] request -> TOOLS',
    '[verify] output format matches template', '[self-check] retry 1/2  fixed', '[gateway] heartbeat  ok',
    '[memory] stale entry refreshed before use', '[route] request -> MODEL', '[guard] out-of-scope edit  BLOCKED',
  ]
  const monitors = [-6, 6].map((x, mi) => {
    kit.box(4.4, 2.8, 0.25, x, 3.7, -12.3, m.dark)
    const s = kit.screen(4.0, 2.4, [512, 300], (c, time) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 512, 300)
      c.fillStyle = '#fff'; c.font = '700 19px "Courier Prime", monospace'
      c.fillText(mi ? 'OPENCLAW · ROUTER' : 'OPENCLAW · GATEWAY', 16, 30)
      c.fillRect(16, 40, 480, 2)
      const start = Math.floor(time * 1.6) + mi * 5
      for (let i = 0; i < 9; i++) c.fillText(LOG[(start + i) % LOG.length].slice(0, 40), 16, 70 + i * 26)
      if (Math.floor(time * 2) % 2) c.fillRect(16, 70 + 8 * 26 + 6, 12, 4)
    }, 0.3)
    s.mesh.position.set(x, 3.7, -12.16)
    return s
  })

  // --- Hazard striping around the belt, cables from the trays down to each station ---
  const hz = document.createElement('canvas'); hz.width = hz.height = 64
  const hg = hz.getContext('2d')
  if (hg) { hg.fillStyle = '#9a9a9a'; hg.fillRect(0, 0, 64, 64); hg.fillStyle = '#1e1e1e'; for (let i = -64; i < 128; i += 22) { hg.beginPath(); hg.moveTo(i, 0); hg.lineTo(i + 11, 0); hg.lineTo(i + 11 - 64, 64); hg.lineTo(i - 64, 64); hg.fill() } }
  const hzTex = new THREE.CanvasTexture(hz); hzTex.wrapS = hzTex.wrapT = THREE.RepeatWrapping; hzTex.repeat.set(1.5, 4.5)
  const hazard = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.6), lambert(0xffffff, { map: hzTex }))
  hazard.rotation.x = -Math.PI / 2; hazard.position.set(0, 0.012, -7.6); hazard.receiveShadow = true; kit.scene.add(hazard)
  const dust = kit.dust({ x0: -6, x1: 6, y0: 0.5, y1: 6, z0: -10, z1: 6 }, 100)

  exitLift(g, 0, 11.3, Math.PI)

  // --- State ---
  let queue: Request[] = []
  let belt: Packet[] = []
  let held: Packet | null = null
  let issued = 0, processed = 0, routedOk = 0, blocked = 0, guardTotal = 0
  let results: boolean[] = []
  let spawnIn = 0.4
  /** Boss: null until the reboot, then how much of the fog is left (4 → 0). */
  let fog: number | null = null
  let fogShown = 0
  const visited = new Set<StationKey>()
  const flights: { pk: Packet; from: THREE.Vector3; to: THREE.Vector3; t: number; correct: boolean; dur: number }[] = []
  const mission = new Mission(g, 'l4', t.bay, {
    begin: startShift,
    step: () => fog === null ? 0 : 1,
    clear: () => { clearPackets(); fog = null; for (const st of Object.values(stations)) { st.known = true; st.sign.visible = true } },
    achs: ['first', 'guard', 'gate', 'walk', 'clean', 'fast', 'fog'],
    stats: () => [[`${routedOk}/${SHIFT}`, t.statRouted], [`${blocked}/${guardTotal}`, t.statRules]],
    cleared: () => {
      g.unlock('fog')
      if (mission.miss === 0) g.unlock('clean')
      if (mission.elapsed < 180) g.unlock('fast')
    },
  })

  // --- Stations ---
  const stations = {} as Record<StationKey, Station>
  for (const key of Object.keys(LAYOUT) as StationKey[]) {
    const s = LAYOUT[key]
    const face = s.x < 0 ? 1 : -1
    const grp = new THREE.Group(); grp.position.set(s.x, 0, s.z); kit.scene.add(grp)
    kit.box(3.6, 0.3, 3.6, 0, 0.15, 0, m.mid, false, grp)
    kit.collide(s.x, s.z, 3.1, 3.1)
    const rx = face * 1.15
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.05, 12), m.metal); col.position.set(rx, 0.82, 0); grp.add(col)
    const ringMat = lambert(0xbdbdbd, { emissive: 0x000000 })
    const recv = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 28), ringMat)
    recv.rotation.x = Math.PI / 2; recv.position.set(rx, 1.4, 0); grp.add(recv)
    kit.hitbox(1.6, 2.4, 1.8, {
      label: () => { const n = stations[key].known ? key : t.fog.unknown; return held ? `[${g.verb}] ${t.routeTo} ${n}` : n },
      peek: () => held || !stations[key].known ? '' : t.stations[key].desc,
      use: () => { if (held) route(key); else if (stations[key].known) g.ui.toast(key, t.stations[key].desc) },
    }, grp).position.set(rx, 1.3, 0)
    const light = kit.spot({ x: s.x, y: 6.6, z: s.z }, { x: s.x + rx * 0.4, y: 0, z: s.z }, 26, 0.52)
    kit.cable(new THREE.Vector3(-face * 3.5, 5.85, s.z), new THREE.Vector3(s.x - face * 0.55, 4.1, s.z), 0.7)
    kit.cable(new THREE.Vector3(-face * 3.5, 5.85, s.z + 0.5), new THREE.Vector3(s.x + rx, 2.4, s.z + 0.3), 1.1, 0.025)
    const sg = kit.sign(key, SUBTITLE[key], 3.2, grp); sg.position.set(-face * 0.4, 4.6, 0); sg.rotation.y = face * Math.PI / 2
    const recvPos = new THREE.Vector3(s.x + rx, 1.4, s.z)
    const st: Station = { key, recv, ringMat, light, face, anim: 0, path: 0, marker: marker(kit.scene), recvPos, sign: sg, known: true, pathMat: new THREE.MeshBasicMaterial({ color: 0x2a2a2a }) }
    const sx = -face * 0.55
    if (key === 'MEMORY') {
      st.discs = []
      for (let i = 0; i < 8; i++) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 28), i % 2 ? m.metal : m.mid)
        d.position.set(sx, 0.5 + i * 0.36, 0); grp.add(d); st.discs.push(d)
        kit.box(0.3, 0.1, 0.3, 0.8, 0, 0, m.dark, false, d)
      }
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 10), m.dark); spine.position.set(sx, 1.9, 0); grp.add(spine)
    } else if (key === 'MODEL') {
      st.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), lambert(0xe0e0e0, { flatShading: true }))
      st.core.position.set(sx, 2.4, 0); grp.add(st.core)
      st.orbit = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.04, 6, 48), m.metal); st.orbit.position.copy(st.core.position); grp.add(st.orbit)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 1.0, 6), m.dark); ped.position.set(sx, 0.8, 0); grp.add(ped)
    } else if (key === 'TOOLS') {
      for (const [dx, dz] of [[-0.7, -1], [-0.7, 1], [0.4, -1], [0.4, 1]]) kit.box(0.08, 2.6, 0.08, sx + dx * -face, 1.6, dz, m.metal, false, grp)
      for (const y of [0.9, 1.7, 2.5]) {
        kit.box(1.2, 0.06, 2.1, sx + face * 0.15, y, 0, m.mid, false, grp)
        for (let i = 0; i < 4; i++) kit.box(0.4, 0.22 + ((i * 7 + y * 10) % 3) * 0.1, 0.35, sx + face * 0.15, y + 0.15, -0.75 + i * 0.5, i % 2 ? m.dark : m.metal, false, grp)
      }
      st.arm = new THREE.Group(); st.arm.position.set(face * 0.2, 0.3, 1.25); grp.add(st.arm)
      kit.box(0.2, 1.6, 0.2, 0, 0.8, 0, m.metal, false, st.arm)
      st.elbow = new THREE.Group(); st.elbow.position.y = 1.6; st.arm.add(st.elbow)
      kit.box(0.16, 1.1, 0.16, 0, 0.55, 0, m.mid, false, st.elbow)
    } else {
      for (const dz of [-1.3, 1.3]) kit.box(0.35, 3.4, 0.35, sx, 1.85, dz, m.metal, false, grp)
      st.bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 2.9), lambert(0xf0f0f0)); st.bar.position.set(sx, 3.3, 0); grp.add(st.bar)
      st.cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.1, 1.1)), new THREE.LineBasicMaterial({ color: 0xffffff }))
      st.cage.position.set(sx, 0.9, 0); grp.add(st.cage)
    }
    // Floor path from the belt to the ring
    const from = new THREE.Vector3(0, 0.02, -3.6), to = new THREE.Vector3(recvPos.x, 0.02, recvPos.z)
    const path = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, from.distanceTo(to)), st.pathMat)
    path.position.copy(from).lerp(to, 0.5); path.lookAt(to.x, 0.02, to.z); kit.scene.add(path)
    stations[key] = st
    kit.throws.push({ pos: recvPos, name: () => held ? (st.known ? key : t.fog.unknown) : null, use: () => route(key) })
  }
  const beltMarker = marker(kit.scene)
  fieldNotes(g, 'l4', [[-11.2, -7.0], [11.2, 2.2], [3.4, -10.6]])
  kit.shadowsOn()

  // --- Packets ---
  const packetGeo = new THREE.OctahedronGeometry(0.28, 0)
  const fragGeo = new THREE.TetrahedronGeometry(0.34, 0)
  const hitGeo = new THREE.SphereGeometry(0.55, 8, 6)
  const quote = (r: Request) => fog === null ? '“' + r.t + '”' : r.t
  function spawn(req: Request) {
    const mat = lambert(0xffffff, { emissive: 0x333333, flatShading: true })
    const mesh = new THREE.Mesh(fog === null ? packetGeo : fragGeo, mat)
    mesh.position.set(0, 2.5, -11.4)
    const pk: Packet = { mesh, mat, req, phase: Math.random() * 6, hit: new THREE.Mesh(hitGeo, m.bright) }
    pk.hit.visible = false
    pk.hit.userData.target = {
      label: () => held ? t.handsFull : `[${g.verb}] ${fog === null ? t.pickUp : t.fog.head}`,
      peek: () => quote(req),
      use: () => pick(pk),
    }
    mesh.add(pk.hit); kit.interact.push(pk.hit)
    kit.scene.add(mesh); belt.push(pk)
    sparks.burst(mesh.position, 14, 2.4)
  }
  function clearPackets() {
    for (const pk of belt) { kit.scene.remove(pk.mesh); kit.removeInteract(pk.hit) }
    if (held) g.camera.remove(held.mesh)
    belt = []; held = null; g.ui.hand(null)
  }

  function pick(pk: Packet) {
    if (!mission.running) return
    if (held) { g.ui.toast(t.handsFull, t.handsFullBody, 'bad'); return }
    belt.splice(belt.indexOf(pk), 1); kit.removeInteract(pk.hit)
    g.camera.attach(pk.mesh)
    pk.mesh.position.set(0.38, -0.32, -1.05); pk.mesh.scale.setScalar(0.42)
    pk.mat.emissive.setScalar(0.47)
    held = pk; g.sfx.pick()
    if (fog === null) g.ui.hand(quote(pk.req)); else g.ui.hand(quote(pk.req), t.fog.head, t.fog.hint)
  }

  function route(key: StationKey) {
    const pk = held
    if (!pk || !mission.running) return
    held = null; g.ui.hand(null)
    const st = stations[key]
    kit.scene.attach(pk.mesh)
    const correct = pk.req.to === key
    flights.push({ pk, from: pk.mesh.position.clone(), to: st.recvPos.clone(), t: 0, correct, dur: 0.28 + st.recvPos.distanceTo(g.camera.position) * 0.035 })
    if (correct) { st.anim = 1; st.path = 1 }

    if (fog !== null) {
      if (correct) {
        fog--
        st.known = true; st.sign.visible = true
        mission.good(key, t.fog.ok)
      } else {
        // A wrong fragment is not lost: it comes back on the belt.
        mission.bad(t.toastMis, t.fog.wrong, t.fog.nudge)
        queue.push(pk.req)
      }
      return
    }

    processed++; results.push(correct)
    if (correct) {
      routedOk++
      if (key === 'GUARD' && pk.req.rule) {
        blocked++
        mission.good(t.toastBlocked, t.rules[pk.req.rule] + '.')
        g.unlock('guard'); g.radioOnce('bayGuard', [t.radio.firstGuard])
        if (blocked === guardTotal) g.unlock('gate')
      } else mission.good(`${t.toastRouted} ${key}`, t.stations[key].ok)
      if (routedOk === 1) { g.unlock('first'); g.radioOnce('bayOk', [t.radio.firstOk]) }
    } else {
      const right = pk.req.to
      mission.bad(t.toastMis, right === 'GUARD' && pk.req.rule ? fill(t.misBreaks, { r: t.rules[pk.req.rule] })
        : key === 'GUARD' ? fill(t.misSafe, { s: right }) : fill(t.misBelonged, { s: right }))
      g.radioOnce('bayMiss', [t.radio.firstMiss])
    }
  }

  function buildQueue() {
    const pool = t.requests
    const pick = (guard: boolean, hard: boolean, n: number) => shuffle(pool.filter((r) => (r.to === 'GUARD') === guard && !!r.hard === hard)).slice(0, n)
    // Plain ones first, to learn the stations. Then requests that hide a broken
    // rule behind an ordinary one, and ones that sound forbidden but are cleared.
    const plain = pick(false, false, 7)
    return [...shuffle([...plain.slice(0, 3), ...pick(true, false, 1)]), ...shuffle([...plain.slice(3), ...pick(true, false, 1), ...pick(true, true, 2), ...pick(false, true, 1)])].slice(0, SHIFT)
  }

  function startShift() {
    clearPackets()
    queue = buildQueue()
    issued = 0; processed = 0; routedOk = 0; blocked = 0; results = []; spawnIn = 0.4; fog = null
    guardTotal = queue.filter((r) => r.to === 'GUARD').length
  }

  /** The reboot: signs blank, fog in, four fragments on the belt. */
  function reboot() {
    fog = 4
    queue = shuffle((Object.keys(LAYOUT) as StationKey[]).map((to) => ({ t: t.fog.frags[to], to })))
    issued = 0; spawnIn = 1.5
    for (const st of Object.values(stations)) { st.known = false; st.sign.visible = false }
    g.fx.noise = 1; g.player.shake = 0.7
    g.sfx.bad()
    g.ui.toast(t.fog.toast[0], t.fog.toast[1], 'bad')
    g.ui.say(t.fog.radio)
  }

  const fogColor = kit.scene.fog as THREE.Fog
  return {
    id: 'l4',
    title: t.floors.l4,
    music: 'bay',
    bounds,
    spawn: [0, 8.5, 0],
    enter: () => mission.briefing(),
    skip: () => mission.finish(true),
    skippable: () => mission.running,
    help: () => mission.help(),
    get answers() { return { held: held?.req.to ?? '' } },
    objective() {
      if (!mission.running) return t.doneObj
      if (fog !== null) return held ? t.fog.obj : t.fog.wait
      if (held) return t.objRoute
      return belt.length ? t.objPick : t.objWait
    },
    update(dt, time, active) {
      if (mission.tick(dt, active)) {
        if (fog === null) mission.hud([[t.routed, `${routedOk}/${SHIFT}`]], Array.from({ length: SHIFT }, (_, i) => results[i]))
        else mission.hud([[t.fog.head, `${4 - fog}/4`]])
        for (const key of Object.keys(LAYOUT) as StationKey[]) {
          const s = LAYOUT[key]
          if (Math.hypot(g.player.pos.x - s.x, g.player.pos.z - s.z) < 4.2) visited.add(key)
        }
        if (visited.size === 4) g.unlock('walk')
        spawnIn -= dt * g.pace
        if (spawnIn <= 0 && issued < queue.length) {
          if (belt.length >= BELT) { mission.bad(t.backlog, t.backlogBody); spawnIn = 12 }
          else {
            spawn(queue[issued++])
            // The shift speeds up.
            spawnIn = fog !== null || issued < 3 ? 1.2 : Math.max(4.8, 9.4 - issued * 0.4)
          }
        }
        if (fog === null && processed >= SHIFT && flights.length === 0) reboot()
        else if (fog === 0 && flights.length === 0) mission.finish()
      }

      // Context loss is literal: the far end of the bay disappears.
      fogShown += ((fog ?? 0) - fogShown) * Math.min(1, dt * 1.5)
      fogColor.near = 9 - fogShown * 2
      fogColor.far = 34 - fogShown * 5.6

      belt.forEach((pk, i) => {
        const p = pk.mesh.position
        p.x += (0 - p.x) * Math.min(1, dt * 3)
        p.z += (-4.4 - i * 1.15 - p.z) * Math.min(1, dt * 2.2)
        p.y += (1.32 + Math.sin(time * 2 + pk.phase) * 0.06 - p.y) * Math.min(1, dt * 3)
        pk.mesh.rotation.y += dt * 1.2; pk.mesh.rotation.x += dt * 0.4
        pk.mat.emissive.setScalar(g.current === pk.hit.userData.target ? 0.75 : 0.2)
      })
      beltTex.offset.y -= dt * 0.35
      if (held) { held.mesh.rotation.y += dt * 2.5; held.mesh.position.y = -0.32 + Math.sin(time * 3) * 0.015 }

      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]
        f.t += dt / f.dur
        const e = Math.min(1, f.t)
        f.pk.mesh.position.lerpVectors(f.from, f.to, e)
        f.pk.mesh.position.y += Math.sin(e * Math.PI) * (f.dur - 0.28) * 4.2
        f.pk.mesh.rotation.x += dt * 9
        f.pk.mesh.scale.setScalar(0.42 * (1 - e * 0.6))
        if (f.t >= 1) {
          kit.scene.remove(f.pk.mesh); flights.splice(i, 1)
          if (f.correct) sparks.burst(f.to, 40, 3.2, 2); else sparks.burst(f.to, 70, 6, 1.2)
        }
      }

      const mb = g.reduceMotion ? 0 : Math.sin(time * 4) * 0.08
      const front = belt[0]
      beltMarker.visible = mission.running && !held && !!front
      if (front) beltMarker.position.set(front.mesh.position.x, front.mesh.position.y + 0.75 + mb, front.mesh.position.z)
      beltMarker.rotation.y += dt * 2

      for (const st of Object.values(stations)) {
        st.anim = Math.max(0, st.anim - dt * 1.4)
        st.path = Math.max(0, st.path - dt * 0.8)
        st.light.intensity = (st.known ? 26 : 9) + st.anim * 45
        st.ringMat.emissive.setScalar(st.anim * 0.9)
        st.pathMat.color.setScalar(0.16 + st.path * 0.84)
        st.recv.rotation.z += dt * (0.6 + st.anim * 8)
        st.marker.visible = mission.running && !!held && !(fog !== null && st.known)
        st.marker.position.set(st.recvPos.x, st.recvPos.y + 0.9 + mb, st.recvPos.z)
        st.marker.rotation.y += dt * 2
        st.discs?.forEach((d, i) => { d.rotation.y += dt * (i % 2 ? 0.3 : -0.25) * (1 + st.anim * 10) })
        if (st.core && st.orbit) {
          st.core.rotation.y += dt * (0.35 + st.anim * 6); st.core.rotation.x += dt * 0.15
          st.orbit.rotation.x = 1.2 + Math.sin(time * 0.6) * 0.3; st.orbit.rotation.y += dt * 0.5
          st.core.scale.setScalar(1 + st.anim * 0.18)
        }
        if (st.arm && st.elbow) {
          st.arm.rotation.y = Math.sin(time * 0.5) * 0.4 + st.anim * 3
          st.elbow.rotation.z = (0.9 + Math.sin(time * 0.7) * 0.2 - st.anim * 0.8) * st.face
        }
        if (st.bar && st.cage) {
          const down = st.anim > 0 ? 1.6 : 3.3
          st.bar.position.y += (down - st.bar.position.y) * Math.min(1, dt * (st.anim > 0 ? 20 : 2))
          st.cage.rotation.y += dt * (0.2 + st.anim * 5)
        }
      }

      for (const l of leds) {
        l.next -= dt
        if (l.next <= 0) { l.mesh.material = l.mesh.material === m.bright ? m.off : m.bright; l.next = 0.15 + Math.random() * 2.5 }
      }
      portalMat.color.setScalar(0.35 + Math.sin(time * 3) * 0.12 + (Math.random() < 0.03 ? 0.3 : 0))
      ring.rotation.z += dt * 0.15
      fan.rotation.y += dt * (g.reduceMotion ? 0.4 : 2.2)
      for (const mon of monitors) mon.update(dt, time)
      dust(dt, time)
      intakeLight.intensity = 18 + Math.sin(time * 2) * 2
      sparks.update(dt)
    },
  }
}
