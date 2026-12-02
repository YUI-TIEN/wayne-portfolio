import type { AchId, FloorId, Lang } from '../i18n'
import type { Grain, RenderStyle } from './render'

// Progress lives in this browser only. Storage can be missing or throw
// (private mode, blocked site data), so every access is guarded and the game
// works the same without it.

export type Rank = 'S' | 'A' | 'B' | 'C'

export interface SaveData {
  v: 1
  lang?: Lang
  sound: boolean
  music: boolean
  grain?: Grain
  /** Look speed multiplier (1 = default). */
  sens?: number
  style?: RenderStyle
  cleared: FloorId[]
  /** Operating contracts collected; ids from floors/contracts.ts. */
  rules: string[]
  /** Index into PALETTES; all but the first unlock when the six floors are cleared. */
  palette?: number
  /** On-call mode: faster timers, unlocked when the six floors are cleared. */
  oncall?: boolean
  achs: AchId[]
  heard: string[]
  /** Field notes read, as "floor-index". */
  notes: string[]
  bestBay?: number
  /** Best run per floor. */
  best: Partial<Record<FloorId, { rank: Rank; time: number }>>
}

const KEY = 'the-stack-save-v1'
// Sound and music default on: nothing plays until the player clicks "Enter",
// and both can be switched off from the title screen or the menu.
const fresh = (): SaveData => ({ v: 1, sound: true, music: true, cleared: [], rules: [], achs: [], heard: [], notes: [], best: {} })

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const d = JSON.parse(raw) as Partial<SaveData>
    return d.v === 1 ? { ...fresh(), ...d } as SaveData : fresh()
  } catch {
    return fresh()
  }
}

export function writeSave(d: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* storage unavailable */ }
}
