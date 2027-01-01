import { useSyncExternalStore } from 'react'
import { correct } from '../../shared/hijri'
import { dayTimes, type PrayerId } from '../../shared/prayer'
import { addDays, dhaka } from '../../shared/time'
import districts from '../data/districts.json'
import { GOALS, REVIEW, clean, type DayLog, type Fast, type OwedId, type State } from './state'
export type { State, DayLog } from './state'

const KEY = 'islamic-app'
const EMPTY: DayLog = { prayers: [], done: [], reps: {}, tasbih: 0 }

function load(): State { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')) } catch { return clean(null) } }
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
/** The day for the Islamic date: after Maghrib it is already tomorrow. */
export function islamicDay(now: number, place = placeOf(state.district)) { const k = dhaka(now).key; return now >= dayTimes(k, place).maghrib ? addDays(k, 1) : k }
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
/** The numbers to choose from: the dhikr's own one first. */
export const goalsFor = (own: number) => [own, ...GOALS.filter((n) => n !== own)]
/** Choose how many to count. The beads of this round stay when they still fit, and the rounds start again, because they have a new size. */
export function setGoal(id: string, goal: number, own: number) {
  set((s) => { const { [id]: _, ...rest } = s.goals, b = s.beads[id]; return { goals: goal === own ? rest : { ...rest, [id]: goal }, ...(b && { beads: { ...s.beads, [id]: { ...b, count: b.count % goal, rounds: 0 } } }) } })
}
/** When to look at a learned dua again: 1, 3, 7, 14, 30, then every 60 days. */
export function reviewed(id: string, knew: boolean) {
  set((s) => { const level = knew ? Math.min((s.lessons[id]?.level ?? -1) + 1, REVIEW.length - 1) : 0; return { lessons: { ...s.lessons, [id]: { level, due: addDays(today(), REVIEW[level]) } } } })
}

export const toggleFav = (id: string) => set((s) => ({ favs: s.favs.includes(id) ? s.favs.filter((x) => x !== id) : [id, ...s.favs] }))
/** Changes how many are left. `made` goes up only when one was really made up. */
export const oweMore = (id: OwedId, by: number, made = 0) => set((s) => { const o = s.owed[id] ?? { left: 0, made: 0 }; return { owed: { ...s.owed, [id]: { left: Math.max(0, o.left + by), made: Math.max(0, o.made + made) } } } })
/** Marks a day of fasting. A day that was added to the missed fasts and turns out to be fasted is taken off again. */
export function markFast(key: string, f: Fast | null) {
  const old = state.fasts[key]
  if (old === 'owed' && f !== 'owed') oweMore('fasts', -1); if (f === 'owed' && old !== 'owed') oweMore('fasts', 1)
  set((s) => { const { [key]: _, ...rest } = s.fasts; return { fasts: f ? { ...rest, [key]: f } : rest } })
}
/** One day up or down, when the date is not the same as at the local mosque. */
export const correctDate = (key: string, by: 1 | -1) => set((s) => ({ moon: correct(key, by, s.moon) }))
/** Everything except what belongs to this one phone. */
export const packed = () => { const { alertsOn, ...rest } = state; return { app: 'noor', saved: new Date().toISOString(), data: rest } }
/** Reads a saved file. Null when it is not a file from this app. */
export function unpack(text: string): { saved: string; data: State } | null {
  try { const x = JSON.parse(text); return x?.app === 'noor' && x.data?.v === 1 ? { saved: String(x.saved), data: { ...clean(x.data), alertsOn: state.alertsOn } } : null } catch { return null }
}
