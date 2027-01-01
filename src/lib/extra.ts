import { fastsFor, type Moon } from '../../shared/hijri'
import { dayTimes, type Place } from '../../shared/prayer'
import { MIN, addDays, pickDaily } from '../../shared/time'
import { k } from './lang'
import { isFriday } from './plan'
import type { DayLog } from './store'

// The prayers beside the five fard ones: how many rakats, when, and how. The hadith behind each one is in proofs.json.
// Rakats follow the Hanafi way, like the prayer times of this app. Written for this app, so a scholar must check it (docs/review.md).
export interface Extra { id: string; name: string; rakats: string; when: string; how: string[]; proofs: string[]; link?: [to: string, name: string] }
const E = {
  fajr: { id: 'fajr', name: k('Sunnah of Fajr'), rakats: k('2 rakats'), when: k('Before the fard of Fajr'), how: [k('Pray 2 short rakats alone, then pray the fard.')], proofs: ['fajr-two', 'twelve'] },
  eid: { id: 'eid', name: k('Eid prayer'), rakats: k('2 rakats'), when: k('On the morning of Eid, with the imam'), how: [k('Pray it with the imam, who says extra takbirs. Then listen to the khutbah.'), k('There is no extra prayer just before it or just after it.')], proofs: ['eid-two'] },
  duha: { id: 'duha', name: k('Duha'), rakats: k('2 rakats, up to 12'), when: k('In the morning, when the sun is well up'), how: [k('Pray 2 rakats at a time. 2 are enough, 4 are better, and you can pray up to 12.'), k('Later in the morning, when it gets hot, is the best time.')], proofs: ['duha'] },
  jumuah: { id: 'jumuah', name: k("Jumu'ah"), rakats: k('4 before, 2 fard, 4 after'), when: k('On Friday, in the time of Dhuhr'), how: [k('Take a bath, wear clean clothes, use scent, and go early.'), k('Pray 4 before the khutbah and listen to it in silence. Pray the 2 fard with the imam, then 4 more.'), k("If you do not go to Jumu'ah, pray Dhuhr as usual.")], proofs: ['jumuah', 'jumuah-four'] },
  dhuhr: { id: 'dhuhr', name: k('Sunnah of Dhuhr'), rakats: k('4 before, 2 after'), when: k('Around the fard of Dhuhr'), how: [k('Pray 4 rakats with one salam before the fard, and 2 after it.')], proofs: ['twelve'] },
  asr: { id: 'asr', name: k('Before Asr'), rakats: k('4 rakats'), when: k('Before the fard of Asr'), how: [k('Pray 4 rakats before the fard. There is reward in it, and no sin if you leave it.'), k('After the fard of Asr there is no extra prayer until Maghrib.')], proofs: ['asr-four'] },
  maghrib: { id: 'maghrib', name: k('Sunnah of Maghrib'), rakats: k('2 rakats'), when: k('After the fard of Maghrib'), how: [k('Pray 2 rakats after the fard.')], proofs: ['twelve'] },
  isha: { id: 'isha', name: k('Sunnah of Isha'), rakats: k('2 rakats'), when: k('After the fard of Isha'), how: [k('Pray 2 rakats after the fard.')], proofs: ['twelve'] },
  taraweeh: { id: 'taraweeh', name: k('Taraweeh'), rakats: k('2 rakats at a time, up to 20'), when: k('After Isha, in Ramadan'), how: [k('Pray 2 rakats at a time, at the mosque or at home.'), k('In most mosques in Bangladesh it is 20 rakats. Some people pray 8. Pray witr after it.')], proofs: ['taraweeh'], link: ['/ramadan', k('Ramadan')] },
  witr: { id: 'witr', name: k('Witr'), rakats: k('3 rakats'), when: k('After Isha, until Fajr'), how: [k('Make it your last prayer of the night. If you may not wake up, pray it before you sleep.'), k('The Hanafi way is 3 rakats with one salam at the end, and Dua Qunut in the third.'), k('In the Hanafi school witr is wajib (a must), so make it up if you miss it.')], proofs: ['witr', 'eleven'] },
  tahajjud: { id: 'tahajjud', name: k('Tahajjud'), rakats: k('2 rakats at a time, up to 8'), when: k('Late at night, best in the last third'), how: [k('Sleep, wake up, and pray 2 rakats at a time. Even 2 are good.'), k('Stay long in sujud and ask Allah for what you need. Pray witr after it, if you have not prayed it yet.')], proofs: ['last-third', 'night'], link: ['/duas/forgiveness', k('Duas for forgiveness')] },
  tawbah: { id: 'tawbah', name: k('Prayer of tawbah'), rakats: k('2 rakats'), when: k('After any sin, big or small'), how: [k('Make wudu well and pray 2 rakats.'), k('Then ask Allah to forgive you, in your own words or with a dua.')], proofs: ['tawbah-two'], link: ['/duas/forgiveness', k('Duas for forgiveness')] },
  istikhara: { id: 'istikhara', name: k('Istikhara'), rakats: k('2 rakats'), when: k('When you have to choose'), how: [k('Pray 2 rakats that are not fard.'), k('Then read the dua of istikhara and name your matter. Ask people you trust too, then go ahead.')], proofs: ['istikhara'], link: ['/duas/hardship#hard-istikhara', k('Read the dua')] },
  wudu: { id: 'wudu', name: k('After wudu'), rakats: k('2 rakats'), when: k('Each time you make wudu'), how: [k('Pray 2 rakats before you get busy with something else.')], proofs: ['wudu-two'] },
  mosque: { id: 'mosque', name: k('When you enter a mosque'), rakats: k('2 rakats'), when: k('Before you sit down'), how: [k('Pray 2 rakats before you sit.'), k('If the fard is about to start, join it instead. During the Friday khutbah, sit down and listen.')], proofs: ['mosque-two'] },
} satisfies Record<string, Extra>
/** Prayers that have no time of their own. */
export const ANY: Extra[] = [E.tawbah, E.wudu, E.mosque, E.istikhara]
/** How they are saved among the things done on a day */
export const doneId = (x: Extra) => `extra-${x.id}`

export interface Slot { x: Extra; from: number; to: number; state: 'past' | 'now' | 'later' }
/** No extra prayer while the sun rises, stands highest or sets, none from dawn on (only the sunnah of Fajr, see slots), and none after the fard of Asr. Gives the end of it. */
export function rest(now: number, key: string, p: Place, log: Pick<DayLog, 'prayers'>): number | null {
  const d = dayTimes(key, p)
  if (now < d.sunrise + 20 * MIN) return d.sunrise + 20 * MIN
  if (now >= d.dhuhr - 15 * MIN && now < d.dhuhr) return d.dhuhr
  return now >= d.asr && now < d.maghrib && (now >= d.maghrib - 20 * MIN || log.prayers.includes('asr')) ? d.maghrib : null
}
/** The extra prayers of one day of the app (Fajr to Fajr), in order. */
export function slots(now: number, key: string, p: Place, moon: Moon, log: Pick<DayLog, 'prayers'>): Slot[] {
  const d = dayTimes(key, p), eid = fastsFor(key, moon).no === 'eid', stop = rest(now, key, p, log) !== null, out: Slot[] = []
  const add = (x: Extra, from: number, to: number) => out.push({ x, from, to, state: now < from ? 'later' : now >= to || (stop && (x !== E.fajr || log.prayers.includes('fajr'))) ? 'past' : 'now' })
  add(E.fajr, d.fajr, d.sunrise)
  add(eid ? E.eid : E.duha, d.sunrise + 20 * MIN, d.dhuhr - 15 * MIN)
  add(isFriday(key) ? E.jumuah : E.dhuhr, d.dhuhr, d.asr)
  add(E.asr, d.asr, d.maghrib - 20 * MIN); add(E.maghrib, d.maghrib, d.isha); add(E.isha, d.isha, d.nextDawn)
  if (fastsFor(addDays(key, 1), moon).ramadan) add(E.taraweeh, d.isha, d.nextDawn)
  add(E.witr, d.isha, d.nextDawn); add(E.tahajjud, d.sunset + ((d.nextDawn - d.sunset) * 2) / 3, d.nextDawn)
  return out
}
/** What to show on Today: what fits now, then what comes next, and one prayer for any time. */
export function suggest(list: Slot[], key: string, least = 3): { soon: Slot[]; any: Extra } {
  return { soon: list.filter((s) => s.state !== 'past').filter((s, i) => i < least || s.state === 'now'), any: pickDaily(ANY, key) }
}
