import { type Level, type Mode, type Lesson, type Surah, prayers } from './materi.ts'
import type { MovementPreferences } from './variasi'
export type Example = 'Ikhwan' | 'Akhwat'
export interface Settings extends MovementPreferences {
  example: Example
  level: Level
  mode: Mode
  sound: boolean
  reduced: boolean
  latin: boolean
  meaning: boolean
  surahs: Surah[]
  subuhSeat: 'Iftirasy' | 'Tawarruk'
  shared: boolean
  variations: boolean
}
export const defaults: Settings = {
  example: 'Ikhwan',
  level: 'PAUD',
  mode: 'Ikuti',
  sound: true,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  latin: true,
  meaning: true,
  surahs: ['Ikhlas', 'Falaq'],
  earsHigh: false,
  foldItidal: false,
  kneesFirst: false,
  betweenKnees: false,
  betweenLeft: 'follow',
  betweenRight: 'follow',
  betweenIndex: false,
  betweenRing: false,
  moveBetweenIndex: false,
  skipRest: false,
  clenchHand: false,
  leftKnee: false,
  rightKnee: false,
  moveIndex: false,
  indexAtIllallah: false,
  indexAfterSalam: false,
  subuhSeat: 'Iftirasy',
  shared: false,
  variations: false,
}
export type Edit = (changes: Partial<Settings>) => void
export interface Progress {
  lesson: Lesson
  at: number
}
export type Note = { gerak: string; hafalan: string; saran: string }
function get<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem('langkah-1-' + key) ?? 'null') ?? initial
  } catch {
    return initial
  }
}
export function save(key: string, data: unknown) {
  try {
    if (data === null) localStorage.removeItem('langkah-1-' + key)
    else localStorage.setItem('langkah-1-' + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
export const prefs = (): Settings => ({ ...defaults, ...get('pref', {}) })
export function progress() {
  const p = get<Progress | null>('pos', null)
  return p && (p.lesson === 'Wudhu' || p.lesson in prayers) && Number.isInteger(p.at) && p.at >= 0
    ? p
    : null
}
export const notes = () => get<Record<string, Note>>('notes', {})
