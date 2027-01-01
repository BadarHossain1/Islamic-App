import { DEFAULT_ALERTS, cleanPrefs, type AlertPrefs } from '../../shared/alerts'
import { cleanMoon, type Moon } from '../../shared/hijri'
import { PRAYERS, type PrayerId } from '../../shared/prayer'
import { dhaka, type Lang } from '../../shared/time'

// Everything the app remembers, and the check that keeps only good values. The same check reads the phone's
// own storage and a file from another phone, so a broken file can never break the app.
export interface DayLog { prayers: PrayerId[]; done: string[]; reps: Record<string, number>; tasbih: number }
export interface Bead { count: number; rounds: number; total: number }
export interface LessonLog { level: number; due: string }
/** 'owed' = not fasted, and already added to the missed fasts */
export type Fast = 'yes' | 'no' | 'owed'
/** How many to count to in the tasbeeh. 33 and 100 come from hadith, the others are only for who wants to count more. */
export const GOALS = [33, 100, 200, 500, 1000] as const
export const OWED = [...PRAYERS, 'witr', 'fasts'] as const
export type OwedId = (typeof OWED)[number]
export interface Owed { left: number; made: number }
export interface Quiz { week: string; asks: { kind: 'name' | 'dua' | 'story'; id: string; options: string[] }[]; picks: string[] }
export const MONEY = ['cash', 'goods', 'gold', 'goldPrice', 'silver', 'silverPrice', 'debts'] as const
export type Zakat = Record<(typeof MONEY)[number], string> & { by: 'silver' | 'gold'; /** Islamic month and day */ day: { m: number; d: number } | null }
export interface State {
  v: 1; since: string; lang: Lang | null; district: number | null; theme: 'auto' | 'light' | 'dark'; size: number; latin: boolean; english: boolean; tipOff: boolean
  dhikr: string; beads: Record<string, Bead>; /** the chosen number for a dhikr, when it is not its own */ goals: Record<string, number>; days: Record<string, DayLog>
  lessons: Record<string, LessonLog>; names: number[]; favs: string[]; quiz: Quiz | null
  moon: Moon; fasts: Record<string, Fast>; owed: Partial<Record<OwedId, Owed>>; zakat: Zakat
  alertsOn: boolean; alerts: AlertPrefs
}
export const NO_ZAKAT: Zakat = { cash: '', goods: '', gold: '', goldPrice: '', silver: '', silverPrice: '', debts: '', by: 'silver', day: null }
/** Steps in days until a learned dua comes back. */
export const REVIEW = [1, 3, 7, 14, 30, 60]

type Any = Record<string, any>
const obj = (x: unknown): Any => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Any) : {})
const int = (x: unknown, max = 1e8) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0)
const bool = (x: unknown, or: boolean) => (typeof x === 'boolean' ? x : or)
const pick = <T,>(x: unknown, from: readonly T[], or: T): T => (from.includes(x as T) ? (x as T) : or)
const id = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length < 60
const ids = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter(id))] : [])
export const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && new Date(`${x}T00:00:00Z`).toJSON()?.slice(0, 10) === x
const map = <T,>(x: unknown, key: (k: string) => boolean, f: (v: any) => T | undefined): Record<string, T> =>
  Object.fromEntries(Object.entries(obj(x)).flatMap(([k, v]) => { if (!key(k)) return []; const y = f(v); return y === undefined ? [] : [[k, y]] }))

/** Turns anything into a good state. Missing or wrong pieces get their first value. */
export function clean(raw: unknown): State {
  const s = obj(raw), z = obj(s.zakat), q = obj(s.quiz)
  return {
    v: 1, since: isDay(s.since) ? s.since : dhaka(Date.now()).key, lang: pick(s.lang, ['en', 'bn', null] as const, null), district: Number.isInteger(s.district) && s.district > 0 && s.district < 100 ? s.district : null,
    theme: pick(s.theme, ['auto', 'light', 'dark'] as const, 'auto'), size: pick(s.size, [0.85, 1, 1.2, 1.4], 1), latin: bool(s.latin, true), english: bool(s.english, true), tipOff: bool(s.tipOff, false),
    dhikr: id(s.dhikr) ? s.dhikr : 'subhanallah', beads: map(s.beads, id, (b) => ({ count: int(b?.count), rounds: int(b?.rounds), total: int(b?.total) })), goals: map(s.goals, id, (n) => pick<number | undefined>(n, GOALS, undefined)),
    days: map(s.days, isDay, (d) => ({ prayers: PRAYERS.filter((p) => Array.isArray(d?.prayers) && d.prayers.includes(p)), done: ids(d?.done), reps: map(d?.reps, id, (n) => int(n) || undefined), tasbih: int(d?.tasbih) })),
    lessons: map(s.lessons, id, (l) => (isDay(l?.due) ? { level: int(l.level, REVIEW.length - 1), due: l.due } : undefined)),
    names: Array.isArray(s.names) ? [...new Set(s.names.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 99))] as number[] : [], favs: ids(s.favs),
    quiz: isDay(q.week) && Array.isArray(q.asks) && q.asks.length > 0 && q.asks.every((a: any) => ['name', 'dua', 'story'].includes(a?.kind) && id(a.id) && ids(a.options).length > 1 && a.options.includes(a.id))
      ? { week: q.week, asks: q.asks.map((a: any) => ({ kind: a.kind, id: a.id, options: ids(a.options) })), picks: (Array.isArray(q.picks) ? q.picks.filter(id) : []).slice(0, q.asks.length) } : null,
    moon: cleanMoon(s.moon), fasts: map(s.fasts, isDay, (f) => pick(f, ['yes', 'no', 'owed'] as const, undefined as never)),
    owed: map(s.owed, (k) => (OWED as readonly string[]).includes(k), (o) => ({ left: int(o?.left, 99999), made: int(o?.made, 99999) })),
    zakat: { ...Object.fromEntries(MONEY.map((k) => [k, typeof z[k] === 'string' ? z[k].slice(0, 18) : ''])) as Record<(typeof MONEY)[number], string>, by: pick(z.by, ['silver', 'gold'] as const, 'silver'), day: int(z.day?.m) >= 1 && int(z.day?.m) <= 12 && int(z.day?.d) >= 1 && int(z.day?.d) <= 30 ? { m: z.day.m, d: z.day.d } : null },
    alertsOn: bool(s.alertsOn, false), alerts: { ...DEFAULT_ALERTS, ...cleanPrefs(s.alerts) },
  }
}
