import { describe, expect, it, vi } from 'vitest'
import { hijri } from '../shared/hijri'
import { dayTimes } from '../shared/prayer'
import { MIN, addDays, at, dayNumber } from '../shared/time'
import duaFile from '../src/data/duas.json'
import lessons from '../src/data/lessons.json'
import names from '../src/data/names.json'
import stories from '../src/data/stories.json'
import type { Dua } from '../src/lib/data'
import { fits, makeQuiz, score, weekOf } from '../src/lib/quiz'
import { fastingNow, ramadanMonth } from '../src/lib/ramadan'
import { NO_ZAKAT, clean, type Zakat } from '../src/lib/state'
import { amount, nextDate, workOut } from '../src/lib/zakat'

vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
const { tasks } = await import('../src/lib/plan')
const DHAKA = { lat: 23.8103, lon: 90.4125 }, MOON = {}
describe('Ramadan mode', () => {
  const now = (key: string, time: string, moon = MOON) => fastingNow(at(key, time), DHAKA, moon)
  it('begins at Maghrib before the first fast and counts to sehri, then to iftar', () => {
    const d = dayTimes('2027-02-09', DHAKA); expect(now('2027-02-08', '12:00')).toBeNull()
    expect(now('2027-02-08', '20:00')).toEqual({ key: '2027-02-09', d: 1, days: 30, next: 'sehri', at: d.sehriEnd }); expect(now('2027-02-09', '03:00')).toMatchObject({ d: 1, next: 'sehri' })
    expect(fastingNow(d.sehriEnd, DHAKA, MOON)).toMatchObject({ d: 1, next: 'iftar', at: d.maghrib }); expect(fastingNow(d.maghrib - MIN, DHAKA, MOON)).toMatchObject({ d: 1, next: 'iftar' }); expect(fastingNow(d.maghrib, DHAKA, MOON)).toMatchObject({ d: 2, next: 'sehri' })
  })
  it('ends at the last iftar, on day 30 or on day 29 when the moon was seen', () => {
    expect(now('2027-03-10', '12:00')).toMatchObject({ d: 30 }); expect(now('2027-03-10', '20:00')).toBeNull()
    const seen = { '1448-10': '2027-03-10' }; expect(now('2027-03-09', '12:00', seen)).toMatchObject({ d: 29, days: 29 }); expect(now('2027-03-09', '20:00', seen)).toBeNull()
  })
  it('shows this Ramadan, then the one that just ended, then the next', () => {
    expect(ramadanMonth('2027-01-08', MOON)).toEqual({ start: '2027-02-09', days: 30, when: 'before' }); expect(ramadanMonth('2027-02-20', MOON)).toEqual({ start: '2027-02-09', days: 30, when: 'now' })
    expect(ramadanMonth('2027-03-11', MOON)).toEqual({ start: '2027-02-09', days: 30, when: 'after' }); expect(ramadanMonth('2027-06-01', MOON).start > '2028-01-01').toBe(true)
  })
  it('puts Taraweeh on the list for the nights of Ramadan only, and the quiz on Friday', () => {
    const has = (key: string, id: string) => tasks(key, MOON).some((x) => x.id === id)
    expect(['2027-02-07', '2027-02-08', '2027-03-09', '2027-03-10'].map((k) => has(k, 'taraweeh'))).toEqual([false, true, true, false]); expect([has('2027-01-08', 'quiz'), has('2027-01-09', 'quiz')]).toEqual([true, false])
  })
})

describe('zakat', () => {
  const z = (x: Partial<Zakat>): Zakat => ({ ...NO_ZAKAT, ...x })
  it('reads numbers the way people type them', () => expect(['1,05,000', '১,০৫,০০০', ' 2.5 ', '২.৫', '', 'abc', '-5', '৳ 50'].map(amount)).toEqual([105000, 105000, 2.5, 2.5, 0, 0, 0, 50]))
  it('just below, on and above the limit', () => {
    // 52.5 bhori x 2,000 = 105,000
    const due = (cash: string) => workOut(z({ cash, silverPrice: '2000' })); expect(due('104999')).toMatchObject({ limit: 105000, due: 0 }); expect(due('105000').due).toBe(2625); expect(due('105001').due).toBe(2626)
  })
  it('adds everything up and takes debts away', () => expect(workOut(z({ cash: '200000', goods: '50000', gold: '2', goldPrice: '150000', silver: '10', silverPrice: '2000', debts: '70000' }))).toEqual({ total: 500000, limit: 105000, due: 12500, need: null }))
  it('can use gold as the limit', () => { const x = { cash: '200000', goldPrice: '150000', silverPrice: '2000' }; expect(workOut(z(x)).due).toBe(5000); expect(workOut(z({ ...x, by: 'gold' }))).toMatchObject({ limit: 1125000, due: 0 }) })
  it('asks for a missing price and never guesses', () => {
    expect(workOut(z({ cash: '900000' }))).toMatchObject({ need: 'silverPrice', due: 0 }); expect(workOut(z({ cash: '900000', gold: '3', silverPrice: '2000' }))).toMatchObject({ need: 'goldPrice', due: 0 }); expect(workOut(z({ silverPrice: '2000', debts: '500' }))).toMatchObject({ total: 0, due: 0 })
  })
  it('finds the next zakat date, also for the 30th of a short month', () => {
    expect(nextDate('2027-01-08', { m: 9, d: 1 }, MOON)).toBe('2027-02-09'); expect(nextDate('2027-02-09', { m: 9, d: 1 }, MOON)).toBe('2027-02-09'); expect(nextDate('2027-02-10', { m: 9, d: 1 }, MOON) > '2028-01-01').toBe(true)
    for (let m = 1; m <= 12; m++) { const h = hijri(nextDate('2027-01-08', { m, d: 30 }, MOON)); expect([m, h.m, h.d]).toEqual([m, m, h.days]) }
  })
})

describe('weekly quiz', () => {
  const c = { names, lessons, stories, duas: duaFile.duas as Dua[] }, seen = (key: string, since: string) => ({ key, since, names: [] as number[], lessons: {} })
  it('a week goes from Friday to Thursday', () => expect(['2027-01-07', '2027-01-08', '2027-01-14', '2027-01-15'].map(weekOf)).toEqual(['2027-01-01', '2027-01-08', '2027-01-08', '2027-01-15']))
  it('asks 7 fair questions with one right answer, for a whole year', () => {
    const words = { name: (id: string) => names.find((n) => String(n.n) === id)!.en, dua: (id: string) => c.duas.find((d) => d.id === id)!.title, story: (id: string) => stories.find((s) => s.id === id)!.lesson }
    for (let k = '2027-02-05'; k < '2028-02-05'; k = addDays(k, 7)) {
      const q = makeQuiz(seen(k, '2027-01-01'), c); expect(q.asks).toHaveLength(7); expect(new Set(q.asks.map((a) => a.kind + a.id)).size).toBe(7); expect(fits(q, c)).toBe(true)
      for (const a of q.asks) { expect(a.options).toContain(a.id); expect(new Set(a.options.map(words[a.kind])).size).toBe(3) }
      expect(clean({ quiz: q }).quiz).toEqual(q)
    }
  })
  it('asks only about things already seen, so the first quiz is shorter', () => {
    const q = makeQuiz(seen('2027-01-08', '2027-01-08'), c), i = dayNumber('2027-01-08') - dayNumber('2027-01-01'); expect(q.asks.map((a) => a.id).sort()).toEqual([String(names[i].n), lessons[i].dua, stories[i].id].sort())
    expect(makeQuiz(seen('2027-01-08', '2027-02-01'), c).asks).toHaveLength(3)
  })
  it('counts right answers and sees when the content changed', () => { const q = makeQuiz(seen('2027-02-05', '2027-01-01'), c); expect(score({ ...q, picks: q.asks.map((a) => a.id) })).toBe(7); expect(score({ ...q, picks: [q.asks[0].id] })).toBe(1); expect(fits({ ...q, asks: [{ kind: 'dua', id: 'x', options: ['x', 'y'] }] }, c)).toBe(false) })
})
