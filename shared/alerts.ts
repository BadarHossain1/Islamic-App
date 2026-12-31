import { cleanMoon, fastsFor, moonQuestion, type FastId, type Moon } from './hijri.js'
import { PRAYERS, PRAYER_BN, PRAYER_NAME, dayTimes, waqts, type Place, type PrayerId } from './prayer.js'
import { MIN, addDays, at, clock, dhaka, digits, type Lang } from './time.js'

export interface Timed { on: boolean; time: string }
export interface AlertPrefs {
  lang: Lang
  start: Record<PrayerId, boolean>
  /** minutes before a prayer ends; 0 = off */
  left: number
  morning: boolean
  evening: boolean
  sleep: Timed
  surah: Timed
  kahf: Timed
  learn: Timed
  /** corrections of the Islamic calendar, see hijri.ts */
  moon: Moon
  /** minutes before sehri ends to wake up; 0 = off. Only in Ramadan. */
  sehri: number
  sehriEnd: boolean
  iftar: boolean
  /** the evening before a sunnah fast */
  fasts: Timed
}
/** Minutes before the end of sehri for the second alert */
export const SEHRI_LAST = 10
export const DEFAULT_ALERTS: AlertPrefs = {
  lang: 'en',
  start: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  left: 20,
  morning: true, evening: true,
  sleep: { on: true, time: '22:30' }, surah: { on: true, time: '22:00' },
  kahf: { on: true, time: '10:00' }, learn: { on: true, time: '08:30' },
  moon: {}, sehri: 60, sehriEnd: true, iftar: true, fasts: { on: false, time: '20:30' },
}
const FASTS: Record<FastId, [string, string]> = {
  arafah: ['the day of Arafah', 'আরাফার দিন'], ashura: ['Ashura, 10 Muharram', 'আশুরা, ১০ মুহাররম'], ashura9: ['9 Muharram, the day before Ashura', '৯ মুহাররম, আশুরার আগের দিন'],
  white: ['one of the white days', 'আইয়ামে বীজের দিন'], monday: ['Monday', 'সোমবার'], thursday: ['Thursday', 'বৃহস্পতিবার'],
}
export interface AlertEvent { id: string; at: number; ttl: number; title: string; body: string; url: string; prayer?: PrayerId }

export function eventsForDay(key: string, place: Place, prefs: AlertPrefs): AlertEvent[] {
  const day = dayTimes(key, place), bn = prefs.lang === 'bn', say = (en: string, bangla: string) => (bn ? bangla : en), time = (ms: number) => clock(ms, prefs.lang), n = digits(prefs.left, prefs.lang)
  const out: AlertEvent[] = []
  const add = (id: string, when: number, minutes: number, title: string, body: string, url: string, prayer?: PrayerId) =>
    out.push({ id: `${key}:${id}`, at: when, ttl: minutes * 60, title, body, url, ...(prayer ? { prayer } : {}) })

  const { ramadan } = fastsFor(key, prefs.moon)
  if (ramadan) {
    if (prefs.sehri) add('sehri', day.sehriEnd - prefs.sehri * MIN, 30, say('Time to wake up for sehri', 'সেহরির জন্য উঠুন'), say(`Sehri ends at ${time(day.sehriEnd)}.`, `সেহরির শেষ সময় ${time(day.sehriEnd)}।`), '/ramadan')
    if (prefs.sehriEnd) add('sehri-end', day.sehriEnd - SEHRI_LAST * MIN, SEHRI_LAST, say(`Sehri ends in ${SEHRI_LAST} minutes`, `সেহরি শেষ হতে আর ${digits(SEHRI_LAST, prefs.lang)} মিনিট`), say(`Stop eating by ${time(day.sehriEnd)}.`, `${time(day.sehriEnd)} এর মধ্যে খাওয়া শেষ করুন।`), '/ramadan')
    if (prefs.iftar) add('maghrib-start', day.maghrib, 15, say('It is time for iftar', 'ইফতারের সময় হয়েছে'), say('Break your fast, say the dua, then pray Maghrib.', 'ইফতার করুন, দোয়া পড়ুন, তারপর মাগরিব পড়ুন।'), '/ramadan')
  }
  const moon = moonQuestion(key, true, prefs.moon)
  if (moon && (moon.m === 9 || moon.m === 10) && (prefs.sehri || prefs.sehriEnd || prefs.iftar))
    add('moon', day.maghrib + 60 * MIN, 120, moon.m === 9 ? say('Does Ramadan start tomorrow?', 'আগামীকাল কি রোজা শুরু?') : say('Is tomorrow Eid?', 'আগামীকাল কি ঈদ?'), say('Hear the news about the moon, then answer in Noor so your alerts are right.', 'চাঁদের খবর জেনে নূরে উত্তর দিন, তাহলে অ্যালার্ট ঠিক থাকবে।'), '/')
  // the evening before a sunnah fast
  const next = addDays(key, 1), { fasts } = fastsFor(next, prefs.moon)
  if (prefs.fasts.on && fasts.length) {
    const [en, bangla] = FASTS[fasts[0]], end = time(dayTimes(next, place).sehriEnd)
    add('fast', at(key, prefs.fasts.time), 180, say('Tomorrow is a sunnah fast', 'আগামীকাল নফল রোজার দিন'), say(`It is ${en}. Sehri ends at ${end}.`, `${bangla}। সেহরির শেষ সময় ${end}।`), '/fasts')
  }

  for (const w of waqts(day)) {
    const name = PRAYER_NAME[w.id], of = `${PRAYER_BN[w.id]}${w.id === 'isha' ? 'র' : 'ের'}`
    if (prefs.start[w.id] && !(ramadan && prefs.iftar && w.id === 'maghrib')) add(`${w.id}-start`, w.start, 15, say(`${name} time has started`, `${of} ওয়াক্ত শুরু হয়েছে`), w.id === 'isha' ? say(`Best before ${time(w.end)}.`, `${time(w.end)} এর আগে পড়া উত্তম।`) : say(`Until ${time(w.end)}. Try to pray early.`, `${time(w.end)} পর্যন্ত। শুরুর দিকেই পড়ার চেষ্টা করুন।`), '/prayer')
    const leftAt = w.end - prefs.left * MIN
    if (prefs.left > 0 && leftAt > w.start)
      add(`${w.id}-left`, leftAt, prefs.left, w.id === 'isha' ? say(`${prefs.left} minutes until the middle of the night`, `মধ্যরাত হতে আর ${n} মিনিট`) : say(`${name} ends in ${prefs.left} minutes`, `${of} ওয়াক্ত শেষ হতে আর ${n} মিনিট`),
        w.id === 'isha' ? say('If you have not prayed Isha yet, please pray now.', 'এশা না পড়ে থাকলে এখনই পড়ে নিন।') : say(`It ends at ${time(w.end)}. If you have not prayed yet, please pray now.`, `শেষ সময় ${time(w.end)}। না পড়ে থাকলে এখনই পড়ে নিন।`), '/prayer', w.id)
  }
  if (prefs.morning) add('morning', day.fajr + 30 * MIN, 120, say('Your morning duas', 'সকালের দোয়া'), say('A few minutes now to be protected all day.', 'এখন কয়েক মিনিট, সারা দিনের হেফাজতের জন্য।'), '/duas/morning')
  if (prefs.evening) add('evening', day.asr + 30 * MIN, 90, say('Your evening duas', 'সন্ধ্যার দোয়া'), say('Read them before Maghrib.', 'মাগরিবের আগে পড়ে নিন।'), '/duas/evening')
  if (prefs.surah.on) add('surah', at(key, prefs.surah.time), 120, say('Time for Surah Al-Mulk', 'সূরা মুলকের সময়'), say('Read it, or just listen, before you sleep.', 'ঘুমের আগে পড়ুন, অথবা শুধু শুনুন।'), '/surahs/67')
  if (prefs.sleep.on) add('sleep', at(key, prefs.sleep.time), 120, say('Duas before you sleep', 'ঘুমের আগের দোয়া'), say('End your day with the name of Allah.', 'আল্লাহর নাম নিয়ে দিনটি শেষ করুন।'), '/duas/sleep')
  if (prefs.learn.on) add('learn', at(key, prefs.learn.time), 180, say('Something new to learn today', 'আজ নতুন কিছু শিখুন'), say("A dua, a name of Allah and a story from the Prophet's life ﷺ.", 'একটি দোয়া, আল্লাহর একটি নাম আর নবীজির ﷺ জীবনের একটি ঘটনা।'), '/learn')
  if (prefs.kahf.on && dhaka(at(key, '12:00')).dow === 5) add('kahf', at(key, prefs.kahf.time), 240, say('It is Friday: Surah Al-Kahf', 'আজ জুমার দিন: সূরা কাহফ'), say('Read or listen today, and send salawat on the Prophet ﷺ.', 'আজ পড়ুন বা শুনুন, আর নবীজির ﷺ ওপর দরুদ পাঠ করুন।'), '/surahs/18')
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
    lang: x?.lang === 'bn' ? 'bn' : 'en',
    start: Object.fromEntries(PRAYERS.map((p) => [p, bool(x?.start?.[p], d.start[p])])) as Record<PrayerId, boolean>,
    left: [0, 10, 15, 20, 30, 45].includes(x?.left) ? x.left : d.left,
    morning: bool(x?.morning, d.morning), evening: bool(x?.evening, d.evening),
    sleep: timed(x?.sleep, d.sleep), surah: timed(x?.surah, d.surah), kahf: timed(x?.kahf, d.kahf), learn: timed(x?.learn, d.learn),
    moon: cleanMoon(x?.moon), sehri: [0, 30, 45, 60, 90].includes(x?.sehri) ? x.sehri : d.sehri, sehriEnd: bool(x?.sehriEnd, d.sehriEnd), iftar: bool(x?.iftar, d.iftar), fasts: timed(x?.fasts, d.fasts),
  }
}
