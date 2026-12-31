import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'
import { MIN, addDays, dhaka } from './time.js'

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export const PRAYERS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
export const PRAYER_NAME: Record<PrayerId, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }
export const PRAYER_BN: Record<PrayerId, string> = { fajr: 'ফজর', dhuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'এশা' }

export interface Place { lat: number; lon: number }
export interface Waqt { id: PrayerId; day: string; start: number; end: number }
/** `dawn` is the calculated start of dawn. `sehriEnd` and `fajr` keep a safe distance from it, like the official timetable. */
export interface Day { key: string; sehriEnd: number; dawn: number; fajr: number; sunrise: number; dhuhr: number; asr: number; sunset: number; maghrib: number; isha: number; midnight: number; nextDawn: number }

/** Official Bangladesh iftar is about 2 minutes after calculated sunset. We never show Maghrib early. */
export const MAGHRIB_MARGIN = 2
/** The official table for Ramadan 2027 ends sehri 1 minute before calculated dawn, and calls Fajr 2 to 3 minutes after it. */
export const SEHRI_MARGIN = 1
export const FAJR_MARGIN = 2

function raw(key: string, p: Place) {
  const [y, m, d] = key.split('-').map(Number)
  const params = CalculationMethod.Karachi()
  params.madhab = Madhab.Hanafi
  return new PrayerTimes(new Coordinates(p.lat, p.lon), new Date(y, m - 1, d), params)
}

export function dayTimes(key: string, p: Place): Day {
  const t = raw(key, p)
  const dawn = t.fajr.getTime()
  const nextDawn = raw(addDays(key, 1), p).fajr.getTime()
  const sunset = t.maghrib.getTime()
  return {
    key, sehriEnd: dawn - SEHRI_MARGIN * MIN, dawn, fajr: dawn + FAJR_MARGIN * MIN, sunrise: t.sunrise.getTime(), dhuhr: t.dhuhr.getTime(), asr: t.asr.getTime(),
    sunset, maghrib: sunset + MAGHRIB_MARGIN * MIN, isha: t.isha.getTime(),
    midnight: Math.floor((sunset + (nextDawn - sunset) / 2) / MIN) * MIN, nextDawn,
  }
}

/** Isha is valid until Fajr, but it is best before the middle of the night, so that is the end we count down to. */
export function waqts(d: Day): Waqt[] {
  const w = (id: PrayerId, start: number, end: number): Waqt => ({ id, day: d.key, start, end })
  return [w('fajr', d.fajr, d.sunrise), w('dhuhr', d.dhuhr, d.asr), w('asr', d.asr, d.sunset), w('maghrib', d.maghrib, d.isha), w('isha', d.isha, d.midnight)]
}

export interface Now { day: Day; current: Waqt | null; late: Waqt | null; next: Waqt }

/** What prayer it is now, and what comes next. `late` is Isha after the middle of the night and before dawn. */
export function prayerNow(now: number, p: Place): Now {
  const day = dayTimes(dhaka(now).key, p)
  if (now < day.fajr) {
    const y = dayTimes(addDays(day.key, -1), p)
    const isha = waqts(y)[4]
    return { day, current: now < isha.end ? isha : null, late: now >= isha.end && now < day.dawn ? isha : null, next: waqts(day)[0] }
  }
  const list = waqts(day)
  const current = list.find((w) => now >= w.start && now < w.end) ?? null
  const next = list.find((w) => w.start > now) ?? waqts(dayTimes(addDays(day.key, 1), p))[0]
  return { day, current, late: !current && now >= day.midnight ? list[4] : null, next }
}
