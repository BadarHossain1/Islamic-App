// Bangladesh is always UTC+6 (no daylight saving), so plain arithmetic is exact on any device or server.
const OFFSET = 6 * 3600_000
export const MIN = 60_000
export const DAY = 86_400_000

export interface Clock { key: string; h: number; m: number; dow: number }

/** Bangladesh date and time for a moment. dow: 0 = Sunday, 5 = Friday */
export function dhaka(ms: number): Clock {
  const d = new Date(ms + OFFSET)
  return { key: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes(), dow: d.getUTCDay() }
}
export const dayNumber = (key: string) => Math.floor(Date.parse(key + 'T00:00:00Z') / DAY)
export const addDays = (key: string, n: number) => new Date(Date.parse(key + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
/** The moment a clock time ("22:30") happens in Bangladesh on a date */
export function at(key: string, hhmm: string): number {
  return Date.parse(`${key}T${hhmm}:00Z`) - OFFSET
}
export type Lang = 'en' | 'bn'
/** Bangla numbers when the app is in Bangla */
export const digits = (x: string | number, lang: Lang = 'en') => (lang === 'bn' ? String(x).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]) : String(x))
/** "4:05", without the part of the day */
export function hm(ms: number, lang: Lang = 'en'): string { const { h, m } = dhaka(ms); return digits(`${h % 12 || 12}:${String(m).padStart(2, '0')}`, lang) }
/** "4:05 pm", or in Bangla the way people say it: "বিকাল ৪:০৫" */
export function clock(ms: number, lang: Lang = 'en'): string {
  const { h } = dhaka(ms)
  if (lang === 'en') return `${hm(ms)} ${h < 12 ? 'am' : 'pm'}`
  return `${h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 17 ? 'বিকাল' : h < 19 ? 'সন্ধ্যা' : 'রাত'} ${hm(ms, lang)}`
}
const DAYS = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'] }
const MONTHS = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'] }
export const weekday = (key: string, lang: Lang = 'en') => DAYS[lang][(dayNumber(key) + 4) % 7]
/** "8 January" */
export const dayMonth = (key: string, lang: Lang = 'en') => `${digits(Number(key.slice(8)), lang)} ${MONTHS[lang][Number(key.slice(5, 7)) - 1]}`
const EPOCH = dayNumber('2027-01-01')
/** Everyone gets the same item on the same day; the list starts again when it ends. */
export function pickDaily<T>(list: T[], key: string): T {
  const i = (dayNumber(key) - EPOCH) % list.length
  return list[i < 0 ? i + list.length : i]
}
