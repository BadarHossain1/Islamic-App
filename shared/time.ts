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
/** "4:05 pm" */
export function clock(ms: number): string {
  const { h, m } = dhaka(ms)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
const EPOCH = dayNumber('2027-01-01')
/** Everyone gets the same item on the same day; the list starts again when it ends. */
export function pickDaily<T>(list: T[], key: string): T {
  const i = (dayNumber(key) - EPOCH) % list.length
  return list[i < 0 ? i + list.length : i]
}
