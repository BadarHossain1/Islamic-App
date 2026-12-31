import { FROM, LONG } from './hijri-table.js'
import { addDays, dayNumber, digits, type Lang } from './time.js'

/** The day a month really started, when it was not the day we expected. "1448-9": "2027-02-09" */
export type Moon = Record<string, string>
export interface Hijri { y: number; m: number; d: number; /** days in this month */ days: number; /** the day this month started */ start: string }

/** Bangladesh sees the new moon about one day after the Saudi calendar starts its month. Checked with Rajab and Ramadan 1448. */
export const LATER = 1
export const MONTH_NAME: Record<Lang, string[]> = {
  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhul-Qa'dah", 'Dhul-Hijjah'],
  bn: ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'],
}
export const monthId = (y: number, m: number) => `${y}-${m}`
export const nextMonth = (y: number, m: number) => (m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 })

interface Month { y: number; m: number; start: string }
/** Every month start we expect, with its day number, made once. */
let plain: (Month & { id: string; n: number })[] | undefined
function expected() {
  if (plain) return plain
  let { y, m } = FROM, n = dayNumber(FROM.key) + LATER; plain = []
  for (let i = 0; i <= LONG.length; i++) { plain.push({ y, m, id: monthId(y, m), n, start: addDays(FROM.key, n - dayNumber(FROM.key)) }); n += LONG[i] === '1' ? 30 : 29; ({ y, m } = nextMonth(y, m)) }
  return plain
}
const memo = new Map<string, Month[]>()
/** All month starts. An answer about the moon wins, but a month always has 29 or 30 days. */
function months(moon: Moon): Month[] {
  const id = JSON.stringify(moon), old = memo.get(id); if (old) return old
  let last = NaN; const out: Month[] = []
  for (const x of expected()) {
    // Ramadan counts as 30 days until someone says the moon was seen, so nobody misses sehri on a day that is still Ramadan
    let n = moon[x.id] ? dayNumber(moon[x.id]) : x.m === 10 && last ? last + 30 : x.n
    if (last) n = Math.min(last + 30, Math.max(last + 29, n))
    out.push(n === x.n ? x : { y: x.y, m: x.m, start: addDays(x.start, n - x.n) }); last = n
  }
  if (memo.size > 9) memo.clear()
  memo.set(id, out); return out
}
/** The Islamic date of a day. The Islamic day itself begins at Maghrib of the evening before. */
export function hijri(key: string, moon: Moon = {}): Hijri {
  const all = months(moon); let lo = 0, hi = all.length - 2
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (all[mid].start <= key) lo = mid; else hi = mid - 1 }
  const { y, m, start } = all[lo]; return { y, m, start, d: dayNumber(key) - dayNumber(start) + 1, days: dayNumber(all[lo + 1].start) - dayNumber(start) }
}
export const hijriText = (h: Hijri, lang: Lang = 'en') => digits(`${h.d} ${MONTH_NAME[lang][h.m - 1]} ${h.y}`, lang)
/** The day a month starts, counted from the month of `key`. */
export function startOf(month: number, key: string, moon: Moon = {}) { return months(moon).find((x) => x.m === month && dayNumber(x.start) >= dayNumber(key))?.start ?? key }

/** The evening of the 29th until the next Maghrib: was the new moon seen? Null when there is nothing to ask. */
export function moonQuestion(key: string, afterMaghrib: boolean, moon: Moon = {}) {
  const night = afterMaghrib ? key : addDays(key, -1), h = hijri(night, moon); if (h.d !== 29) return null
  const next = nextMonth(h.y, h.m), id = monthId(next.y, next.m)
  return moon[id] ? null : { id, m: next.m, seen: addDays(night, 1), notSeen: addDays(night, 2) }
}

/** Moves the date of a day by one, for someone whose mosque says something else. Months before it move too when they have to. */
export function correct(key: string, by: 1 | -1, moon: Moon = {}): Moon {
  const all = months(moon), h = hijri(key, moon), out = { ...moon }
  for (let i = all.findIndex((x) => x.y === h.y && x.m === h.m), start = addDays(h.start, -by); i > 0; i--, start = addDays(all[i].start, -by)) {
    out[monthId(all[i].y, all[i].m)] = start
    const long = dayNumber(start) - dayNumber(all[i - 1].start); if (long === 29 || long === 30) break
  }
  return cleanMoon(out)
}

/** Only real corrections: the right form, close to the expected day, and not more than a few. */
export function cleanMoon(x: unknown): Moon {
  if (!x || typeof x !== 'object') return {}
  const near = new Map(expected().map((v) => [v.id, v.n]))
  return Object.fromEntries(Object.entries(x).filter(([id, day]) => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && Math.abs(dayNumber(day) - (near.get(id) ?? NaN)) <= 3).slice(-6)) as Moon
}

export type FastId = 'monday' | 'thursday' | 'white' | 'arafah' | 'ashura' | 'ashura9'
export interface FastDay { fasts: FastId[]; ramadan: boolean; /** Eid and the three days after Eid al-Adha */ no: 'eid' | 'tashriq' | null; /** any six days of this month */ shawwal: boolean }
export function fastsFor(key: string, moon: Moon = {}): FastDay {
  const { m, d } = hijri(key, moon), dow = (dayNumber(key) + 4) % 7, ramadan = m === 9
  const no = (m === 10 && d === 1) || (m === 12 && d === 10) ? 'eid' : m === 12 && d >= 11 && d <= 13 ? 'tashriq' : null
  const fasts: FastId[] = []
  if (!ramadan && !no) {
    if (m === 12 && d === 9) fasts.push('arafah')
    if (m === 1 && d === 9) fasts.push('ashura9')
    if (m === 1 && d === 10) fasts.push('ashura')
    if (d >= 13 && d <= 15) fasts.push('white')
    if (dow === 1) fasts.push('monday')
    if (dow === 4) fasts.push('thursday')
  }
  return { fasts, ramadan, no, shawwal: m === 10 && !no }
}
