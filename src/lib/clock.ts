import { useSyncExternalStore } from 'react'
import { MIN } from '../../shared/time'
// One shared clock. It only moves when the minute changes, or when the app is opened again.
let now = Date.now(), timer: ReturnType<typeof setTimeout> | undefined
const subs = new Set<() => void>()
const tick = () => { now = Date.now(); subs.forEach((f) => f()); clearTimeout(timer); timer = setTimeout(tick, MIN - (now % MIN) + 20) }
document.addEventListener('visibilitychange', () => { if (!document.hidden && subs.size) tick() })
// This must stay one fixed function. A new one on every draw would subscribe again, tick again and draw again without end.
const listen = (f: () => void) => { subs.add(f); if (subs.size === 1) queueMicrotask(tick); return () => { subs.delete(f); if (!subs.size) clearTimeout(timer) } }
export const useNow = () => useSyncExternalStore(listen, () => now)
/** "1 h 12 min", "8 min" */
export function span(ms: number) { const m = Math.max(1, Math.ceil(ms / MIN)), h = Math.floor(m / 60); return [h && `${h} h`, (m % 60 || !h) && `${m % 60} min`].filter(Boolean).join(' ') }
/** "Friday, 1 January" */
export const longDate = (key: string) => new Date(key + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
