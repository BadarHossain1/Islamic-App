import { fastsFor, hijri, startOf, type Moon } from '../../shared/hijri'
import { dayTimes, type Place } from '../../shared/prayer'
import { addDays, dayNumber, dhaka } from '../../shared/time'

/** The fast we are in, or the one that comes next tonight. `at` is the end of sehri, or iftar. */
export interface Fasting { key: string; d: number; days: number; next: 'sehri' | 'iftar'; at: number }
/** Null outside Ramadan. It begins at Maghrib of the evening before the first fast, and ends at the last iftar. */
export function fastingNow(now: number, place: Place, moon: Moon): Fasting | null {
  const today = dhaka(now).key, day = dayTimes(today, place), key = now < day.maghrib ? today : addDays(today, 1)
  if (!fastsFor(key, moon).ramadan) return null
  const x = key === today ? day : dayTimes(key, place), h = hijri(key, moon), sehri = now < x.sehriEnd
  return { key, d: h.d, days: h.days, next: sehri ? 'sehri' : 'iftar', at: sehri ? x.sehriEnd : x.maghrib }
}
/** The Ramadan to show: this one, the one that just ended (all of Shawwal), or the next one. */
export function ramadanMonth(key: string, moon: Moon): { start: string; days: number; when: 'before' | 'now' | 'after' } {
  const h = hijri(key, moon)
  if (h.m === 9) return { start: h.start, days: h.days, when: 'now' }
  if (h.m === 10) { const r = hijri(addDays(h.start, -1), moon); return { start: r.start, days: r.days, when: 'after' } }
  const start = startOf(9, key, moon); return { start, days: hijri(start, moon).days, when: 'before' }
}
export const daysUntil = (from: string, to: string) => dayNumber(to) - dayNumber(from)
