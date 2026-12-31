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
