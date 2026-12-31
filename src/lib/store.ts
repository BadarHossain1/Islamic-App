import { useSyncExternalStore } from 'react'
import { DEFAULT_ALERTS, type AlertPrefs } from '../../shared/alerts'
import districts from '../data/districts.json'
import { dayTimes, type PrayerId } from '../../shared/prayer'
import { addDays, dhaka, type Lang } from '../../shared/time'

export interface DayLog { prayers: PrayerId[]; done: string[]; reps: Record<string, number>; tasbih: number }
export interface Bead { count: number; rounds: number; total: number }
export interface LessonLog { level: number; due: string }
export interface State {
  v: 1; lang: Lang | null; district: number | null; theme: 'auto' | 'light' | 'dark'; size: number; latin: boolean; english: boolean; tipOff: boolean
  dhikr: string; beads: Record<string, Bead>; days: Record<string, DayLog>
  lessons: Record<string, LessonLog>; names: number[]; alertsOn: boolean; alerts: AlertPrefs
}
const KEY = 'islamic-app'
const FIRST: State = { v: 1, lang: null, district: null, theme: 'auto', size: 1, latin: true, english: true, tipOff: false, dhikr: 'subhanallah', beads: {}, days: {}, lessons: {}, names: [], alertsOn: false, alerts: DEFAULT_ALERTS }
const EMPTY: DayLog = { prayers: [], done: [], reps: {}, tasbih: 0 }

function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s?.v === 1 ? { ...FIRST, ...s, alerts: { ...DEFAULT_ALERTS, ...s.alerts } } : FIRST } catch { return FIRST }
}
let state = load()
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage is full or blocked: the app still works for this visit */ } }

export const getState = () => state
export function set(change: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  write(); tell()
}
// two open windows stay the same
addEventListener('storage', (e) => { if ((e as StorageEvent).key === KEY) { state = load(); tell() } })
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore(listen, () => pick(state))

export const DHAKA = districts.find((d) => d.name === 'Dhaka')!
export const placeOf = (id: number | null) => districts.find((d) => d.id === id) ?? DHAKA
export const usePlace = () => placeOf(useStore((s) => s.district))
/** The app's day starts at Fajr, so duas read at 12:30 at night still count for the day that is ending. */
export function appDay(now: number, place = placeOf(state.district)) { const k = dhaka(now).key; return now < dayTimes(k, place).fajr ? addDays(k, -1) : k }
export const today = () => appDay(Date.now())
export const dayLog = (s: State, key: string): DayLog => s.days[key] ?? EMPTY
export function editDay(key: string, change: (d: DayLog) => Partial<DayLog>) {
  set((s) => { const d = dayLog(s, key); return { days: { ...s.days, [key]: { ...d, ...change(d) } } } })
}
export const markDone = (id: string, key = today()) => { if (!dayLog(state, key).done.includes(id)) editDay(key, (d) => ({ done: [...d.done, id] })) }
export const toggleDone = (id: string, key = today()) => editDay(key, (d) => ({ done: d.done.includes(id) ? d.done.filter((x) => x !== id) : [...d.done, id] }))
export const togglePrayer = (id: PrayerId, key: string) => editDay(key, (d) => ({ prayers: d.prayers.includes(id) ? d.prayers.filter((x) => x !== id) : [...d.prayers, id] }))

/** Days in a row with all five prayers. Today only adds to it, it never breaks it. */
export function streak(s: State, key: string): number {
  const full = (k: string) => dayLog(s, k).prayers.length === 5
  let n = full(key) ? 1 : 0
  for (let k = addDays(key, -1); full(k); k = addDays(k, -1)) n++
  return n
}
/** One tap on the beads. Returns true when a round is finished. */
export function countBead(id: string, target: number): boolean {
  const b = state.beads[id] ?? { count: 0, rounds: 0, total: 0 }
  const full = b.count + 1 >= target
  set((s) => ({ beads: { ...s.beads, [id]: { count: full ? 0 : b.count + 1, rounds: b.rounds + (full ? 1 : 0), total: b.total + 1 } } }))
  editDay(today(), (d) => ({ tasbih: d.tasbih + 1 }))
  return full
}
/** When to look at a learned dua again: 1, 3, 7, 14, 30, then every 60 days. */
export const REVIEW = [1, 3, 7, 14, 30, 60]
export function reviewed(id: string, knew: boolean) {
  set((s) => { const level = knew ? Math.min((s.lessons[id]?.level ?? -1) + 1, REVIEW.length - 1) : 0; return { lessons: { ...s.lessons, [id]: { level, due: addDays(today(), REVIEW[level]) } } } })
}
