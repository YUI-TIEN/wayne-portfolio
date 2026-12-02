import * as THREE from 'three'
import { lambert } from '../engine/kit'
import type { Game } from '../game'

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
