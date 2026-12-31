import { PRAYERS, PRAYER_NAME, dayTimes, waqts, type Place, type PrayerId } from './prayer.js'
import { MIN, addDays, at, clock, dhaka } from './time.js'

export interface Timed { on: boolean; time: string }
export interface AlertPrefs {
  start: Record<PrayerId, boolean>
  /** minutes before a prayer ends; 0 = off */
  left: number
  morning: boolean
  evening: boolean
  sleep: Timed
  surah: Timed
  kahf: Timed
  learn: Timed
}
export const DEFAULT_ALERTS: AlertPrefs = {
  start: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  left: 20,
  morning: true, evening: true,
  sleep: { on: true, time: '22:30' }, surah: { on: true, time: '22:00' },
  kahf: { on: true, time: '10:00' }, learn: { on: true, time: '08:30' },
}
export interface AlertEvent { id: string; at: number; ttl: number; title: string; body: string; url: string; prayer?: PrayerId }

export function eventsForDay(key: string, place: Place, prefs: AlertPrefs): AlertEvent[] {
  const day = dayTimes(key, place)
  const out: AlertEvent[] = []
  const add = (id: string, when: number, minutes: number, title: string, body: string, url: string, prayer?: PrayerId) =>
    out.push({ id: `${key}:${id}`, at: when, ttl: minutes * 60, title, body, url, ...(prayer ? { prayer } : {}) })

  for (const w of waqts(day)) {
    const name = PRAYER_NAME[w.id]
    if (prefs.start[w.id]) add(`${w.id}-start`, w.start, 15, `${name} time has started`, w.id === 'isha' ? `Best before ${clock(w.end)}.` : `Until ${clock(w.end)}. Try to pray early.`, '/prayer')
    const leftAt = w.end - prefs.left * MIN
    if (prefs.left > 0 && leftAt > w.start)
      add(`${w.id}-left`, leftAt, prefs.left, w.id === 'isha' ? `${prefs.left} minutes until the middle of the night` : `${name} ends in ${prefs.left} minutes`,
        w.id === 'isha' ? 'If you have not prayed Isha yet, please pray now.' : `It ends at ${clock(w.end)}. If you have not prayed yet, please pray now.`, '/prayer', w.id)
  }
  if (prefs.morning) add('morning', day.fajr + 30 * MIN, 120, 'Your morning duas', 'A few minutes now to be protected all day.', '/duas/morning')
  if (prefs.evening) add('evening', day.asr + 30 * MIN, 90, 'Your evening duas', 'Read them before Maghrib.', '/duas/evening')
  if (prefs.surah.on) add('surah', at(key, prefs.surah.time), 120, 'Time for Surah Al-Mulk', 'Read it, or just listen, before you sleep.', '/surahs/67')
  if (prefs.sleep.on) add('sleep', at(key, prefs.sleep.time), 120, 'Duas before you sleep', 'End your day with the name of Allah.', '/duas/sleep')
  if (prefs.learn.on) add('learn', at(key, prefs.learn.time), 180, 'Something new to learn today', "A dua, a name of Allah and a story from the Prophet's life ﷺ.", '/learn')
  if (prefs.kahf.on && dhaka(at(key, '12:00')).dow === 5) add('kahf', at(key, prefs.kahf.time), 240, 'It is Friday: Surah Al-Kahf', 'Read or listen today, and send salawat on the Prophet ﷺ.', '/surahs/18')
  return out.sort((a, b) => a.at - b.at)
}

/** Alerts that fall after `from` and up to `to`. Prayers already marked as done get no "minutes left" alert. */
export function dueAlerts(from: number, to: number, place: Place, prefs: AlertPrefs, done: string[] = []): AlertEvent[] {
  const today = dhaka(to).key
  return [addDays(today, -1), today].flatMap((k) => eventsForDay(k, place, prefs))
    .filter((e) => e.at > from && e.at <= to && !(e.prayer && done.includes(`${e.id.slice(0, 10)}:${e.prayer}`)))
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
/** Turns anything a client sends into safe settings. */
export function cleanPrefs(x: any): AlertPrefs {
  const d = DEFAULT_ALERTS
  const bool = (v: unknown, or: boolean) => (typeof v === 'boolean' ? v : or)
  const timed = (v: any, or: Timed): Timed => ({ on: bool(v?.on, or.on), time: TIME.test(v?.time) ? v.time : or.time })
  return {
    start: Object.fromEntries(PRAYERS.map((p) => [p, bool(x?.start?.[p], d.start[p])])) as Record<PrayerId, boolean>,
    left: [0, 10, 15, 20, 30, 45].includes(x?.left) ? x.left : d.left,
    morning: bool(x?.morning, d.morning), evening: bool(x?.evening, d.evening),
    sleep: timed(x?.sleep, d.sleep), surah: timed(x?.surah, d.surah), kahf: timed(x?.kahf, d.kahf), learn: timed(x?.learn, d.learn),
  }
}
