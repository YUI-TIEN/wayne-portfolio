import * as THREE from 'three'
import { lambert } from '../engine/kit'
import type { Game } from '../game'
import { h, button } from '../ui'
import { fill, type FloorId } from '../i18n'
import { MAIN_FLOORS } from './contracts'
import { GUIDE, NOTES_PER_FLOOR } from './guide'

/** A lift back to the lobby. At yaw 0 the doors face +z. */
export function exitLift(g: Game, x: number, z: number, yaw: number) {
  const { kit, t } = g
  const lift = new THREE.Group(); lift.position.set(x, 0, z); lift.rotation.y = yaw; kit.scene.add(lift)
  kit.box(3.4, 0.35, 0.4, 0, 3.6, 0, kit.mat.metal, false, lift)
  for (const sx of [-1, 1]) {
    kit.box(0.22, 3.6, 0.4, sx * 1.65, 1.8, 0, kit.mat.metal, false, lift)
    kit.box(1.5, 3.4, 0.1, sx * 0.78, 1.7, -0.05, lambert(sx < 0 ? 0xbdbdbd : 0xa8a8a8), false, lift)
  }
  kit.sign('LOBBY', 'take the lift', 2.4, lift).position.set(0, 4.3, 0.1)
  kit.hitbox(3.2, 3.6, 1, {
    label: () => `[${g.verb}] ${t.backToLobby}`,
    use: () => { g.sfx.lift(); void g.goto('lobby') },
  }, lift).position.set(0, 1.8, 0.3)
  return lift
}

/**
 * Optional reading: slips of paper left around a floor. Reading one pauses the floor.
 * While `busy` (a full hand, a boss) a click belongs to the fight and never opens one.
 */
export function fieldNotes(g: Game, id: FloorId, spots: [x: number, z: number][], busy = () => false) {
  const { kit, t } = g
  GUIDE[g.lang][id].notes.forEach(([title, body], i) => {
    const key = `${id}-${i}`, [x, z] = spots[i]
    const read = () => g.save.notes.includes(key)
    kit.cyl(0.03, 0.16, 0.95, x, 0.47, z, kit.mat.metal, 8)
    const slip = new THREE.Group(); slip.position.set(x, 1.22, z); kit.scene.add(slip)
    for (const s of [0, Math.PI]) {
      const c = kit.card(0.34, 0.44, 120, (q, W, H) => {
        q.fillStyle = '#fff'; q.fillRect(0, 0, W, H); q.fillStyle = '#000'; q.fillRect(14, 16, W * 0.5, 12)
        for (let k = 0; k < 6; k++) q.fillRect(14, 46 + k * 17, W - 28 - (k % 3) * 18, 5)
      }, slip)
      c.mesh.rotation.y = s; c.mesh.position.z = s ? -0.004 : 0.004
    }
    kit.collide(x, z, 0.3, 0.3)
    kit.hitbox(0.7, 1.1, 0.7, {
      label: () => busy() ? t.note : `[${g.verb}] ${read() ? t.noteRead : t.note}`, peek: () => read() ? title : '',
      use: () => {
        if (busy()) return
        if (!read()) {
          g.save.notes.push(key); g.persist(); g.sfx.pick()
          if (MAIN_FLOORS.every((f) => g.save.notes.filter((n) => n.startsWith(f + '-')).length === NOTES_PER_FLOOR)) g.unlock('notes')
        }
        const n = g.save.notes.filter((k) => k.startsWith(id + '-')).length
        g.showSheet((root) => root.append(
          h('span', { class: 'label' }, fill(t.noteOf, { a: String(n), b: String(NOTES_PER_FLOOR) })),
          h('h2', {}, title), h('p', { class: 'lede' }, body),
          h('div', { class: 'actions' }, button(t.resume, () => g.resume(), 'primary')),
        ))
      },
    }).position.set(x, 1.15, z)
    kit.tickers.push((dt, time) => {
      slip.rotation.y += dt * (read() ? 0.25 : 1.1)
      slip.position.y = (read() ? 1.1 : 1.24) + (g.reduceMotion || read() ? 0 : Math.sin(time * 2 + i) * 0.05)
    })
  })
}

export function shuffle<T>(a: readonly T[]) {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

/** Shuffle that never leaves every element where it started (for matching puzzles). */
export function derange<T>(a: readonly T[]) {
  for (let n = 0; n < 20; n++) { const b = shuffle(a); if (a.length < 2 || b.filter((v, i) => v === a[i]).length <= 1) return b }
  return a.slice().reverse()
}
