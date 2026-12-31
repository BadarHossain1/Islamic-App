import { addDays, dayNumber, pickDaily } from '../../shared/time'
import type { Dua, Lesson, Name, Story } from './data'
import type { LessonLog, Quiz } from './state'

export const QUESTIONS = 7
const OPTIONS = 3, LOOK_BACK = 60
/** The week begins on Friday. */
export const weekOf = (key: string) => addDays(key, -((dayNumber(key) + 6) % 7))

/** Random, but the same for the same week. */
function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
function shuffled<T>(list: T[], roll: () => number) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

type Ask = Quiz['asks'][number]
/** What each item looks like as an answer, so two answers are never the same words. */
interface Item { kind: Ask['kind']; id: string; words: string; same: string }
export interface Seen { key: string; since: string; names: number[]; lessons: Record<string, LessonLog> }
export interface Content { names: Name[]; lessons: Lesson[]; stories: Story[]; duas: Dua[] }

/** Up to 7 questions about things this person has already met: on Today, in the lessons or in the names. */
export function makeQuiz(seen: Seen, c: Content): Quiz {
  const week = weekOf(seen.key), roll = dice(dayNumber(week)), first = [seen.since, addDays(seen.key, -LOOK_BACK)].sort()[1]
  const days: string[] = []; for (let k = first; k <= seen.key; k = addDays(k, 1)) days.push(k)
  if (!days.length) days.push(seen.key)
  const all: Record<Ask['kind'], Item[]> = {
    name: c.names.map((n) => ({ kind: 'name', id: String(n.n), words: n.en, same: n.ar })),
    dua: c.lessons.flatMap((l) => { const d = c.duas.find((x) => x.id === l.dua); return d ? [{ kind: 'dua' as const, id: d.id, words: d.title, same: d.ar }] : [] }),
    story: c.stories.map((s) => ({ kind: 'story', id: s.id, words: s.lesson, same: s.id })),
  }
  const met = {
    name: new Set([...seen.names.map(String), ...days.map((k) => String(pickDaily(c.names, k).n))]),
    dua: new Set([...Object.keys(seen.lessons), ...days.map((k) => pickDaily(c.lessons, k).dua)]),
    story: new Set(days.map((k) => pickDaily(c.stories, k).id)),
  }
  const pool = (kind: Ask['kind']) => shuffled(all[kind].filter((x) => met[kind].has(x.id)), roll)
  const names = pool('name'), duas = pool('dua'), stories = pool('story')
  const chosen = [...names.splice(0, 3), ...duas.splice(0, 2), ...stories.splice(0, 2)]
  chosen.push(...shuffled([...names, ...duas, ...stories], roll).slice(0, QUESTIONS - chosen.length))
  const asks = shuffled(chosen, roll).map((x): Ask => {
    const options = [x]
    for (const o of shuffled(all[x.kind], roll)) { if (options.length === OPTIONS) break; if (options.every((y) => y.words !== o.words && y.same !== o.same)) options.push(o) }
    return { kind: x.kind, id: x.id, options: shuffled(options, roll).map((o) => o.id) }
  })
  return { week, asks, picks: [] }
}
export const score = (q: Quiz) => q.asks.filter((a, i) => q.picks[i] === a.id).length
/** False when the app's content changed and a saved question can no longer be shown. */
export const fits = (q: Quiz, c: Content) => q.asks.every((a) => a.options.every((id) => (a.kind === 'name' ? c.names.some((n) => String(n.n) === id) : a.kind === 'dua' ? c.duas.some((d) => d.id === id) : c.stories.some((s) => s.id === id))))
