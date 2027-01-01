import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { dayTimes } from '../shared/prayer'
import { MIN, addDays, at } from '../shared/time'
import type { Story, SurahInfo, Verse } from '../src/lib/data'
import { BISMILLAH, pieces, wordAt } from '../src/lib/words'
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('addEventListener', () => {})
const { ANY, rest, slots, suggest } = await import('../src/lib/extra'), { surahsFor } = await import('../src/lib/surahs'), { another, mixed, prophetOf } = await import('../src/lib/prophets')
const read = <T,>(f: string): T => JSON.parse(readFileSync(`src/data/${f}.json`, 'utf8'))

const P = { lat: 23.8103, lon: 90.4125 }, none = { prayers: [], done: [] }
describe('extra prayers', () => {
  const ids = (key: string, time = '10:00', log = none as Parameters<typeof rest>[3]) => slots(at(key, time), key, P, {}, log).map((s) => s.x.id)
  const now = (key: string, time: string, log = none as Parameters<typeof rest>[3]) => slots(at(key, time), key, P, {}, log).filter((s) => s.state === 'now').map((s) => s.x.id)
  it('changes on Fridays, in Ramadan and on Eid', () => {
    expect(ids('2027-01-09')).toEqual(['fajr', 'duha', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr', 'tahajjud'])
    expect(ids('2027-01-08')).toContain('jumuah'); expect(ids('2027-01-08')).not.toContain('dhuhr'); expect(ids('2027-02-13')).toContain('taraweeh')
    const eid = ids('2027-03-11'); expect(eid).toContain('eid'); expect(eid).not.toContain('duha'); expect(eid).not.toContain('taraweeh')
  })
  it('says which prayer fits now', () => {
    expect(now('2027-01-09', '05:40')).toEqual(['fajr']); expect(now('2027-01-09', '10:00')).toEqual(['duha']); expect(now('2027-01-09', '13:00')).toEqual(['dhuhr']); expect(now('2027-01-09', '21:00')).toEqual(['isha', 'witr'])
    const day = dayTimes('2027-01-09', P), late = slots(at('2027-01-10', '03:30'), '2027-01-09', P, {}, none as never); expect(late.filter((s) => s.state === 'now').map((s) => s.x.id)).toContain('tahajjud')
    const t = late.find((s) => s.x.id === 'tahajjud')!; expect(t.to).toBe(day.nextDawn); expect((t.to - t.from) * 3).toBeCloseTo(day.nextDawn - day.sunset, -1)
  })
  it('never offers a prayer while the sun rises, stands highest or sets, on any day of the year and in any corner of the country', () => {
    for (const p of [P, { lat: 20.87, lon: 92.3 }, { lat: 26.33, lon: 88.55 }]) for (let i = 0, key = '2027-01-01'; i < 365; i += 5, key = addDays(key, 5)) {
      const d = dayTimes(key, p), bad = [d.sunrise, d.sunrise + 19 * MIN, d.dhuhr - 14 * MIN, d.dhuhr - 1, d.maghrib - 19 * MIN, d.maghrib - 1]
      for (const x of bad) { expect([key, rest(x, key, p, none) !== null]).toEqual([key, true]); expect(slots(x, key, p, {}, none).filter((s) => s.state === 'now').map((s) => s.x.id)).toEqual([]) }
      expect([key, rest(d.fajr, key, p, none)]).toEqual([key, d.sunrise + 20 * MIN]); expect(slots(d.fajr, key, p, {}, none).filter((s) => s.state === 'now').map((s) => s.x.id)).toEqual(['fajr'])
      for (const x of [d.sunrise + 20 * MIN, d.dhuhr, d.asr, d.maghrib, d.isha, d.nextDawn - 1]) expect([key, rest(x, key, p, none)]).toEqual([key, null])
      for (const s of slots(d.dhuhr, key, p, {}, none)) expect([key, s.x.id, s.to > s.from]).toEqual([key, s.x.id, true])
    }
  })
  it('stops after the fard of Fajr and of Asr', () => {
    expect(now('2027-01-09', '05:50', { prayers: ['fajr'] })).toEqual([]); expect(now('2027-01-09', '16:10')).toEqual(['asr']); expect(now('2027-01-09', '16:10', { prayers: ['asr'] })).toEqual([])
    expect(rest(at('2027-01-09', '16:10'), '2027-01-09', P, { prayers: ['asr'] })).toBe(dayTimes('2027-01-09', P).maghrib)
  })
  it('shows a short list on Today, and every prayer has its hadith', () => {
    const list = slots(at('2027-02-13', '21:00'), '2027-02-13', P, {}, none), { soon, any } = suggest(list, '2027-02-13'); expect(soon.map((s) => s.x.id)).toEqual(['isha', 'taraweeh', 'witr']); expect(ANY).toContain(any)
    const proofs = read<Record<string, unknown>>('proofs'); for (const x of [...ANY, ...list.map((s) => s.x), ...slots(0, '2027-03-11', P, {}, none).map((s) => s.x), ...slots(0, '2027-01-08', P, {}, none).map((s) => s.x)]) { expect(x.proofs.length).toBeGreaterThan(0); for (const p of x.proofs) expect(proofs[p]).toBeTruthy() }
  })
})
describe('surahs for today', () => {
  const all = read<SurahInfo[]>('surahs'), of = (key: string) => surahsFor(key, all).map((r) => [r.id, r.list.map((s) => s.n)] as const)
  it('has Al-Kahf on Fridays only, and the nightly and protecting surahs each day', () => {
    expect(of('2027-01-08')[0]).toEqual(['friday', [18]]); expect(of('2027-01-09').map((r) => r[0])).toEqual(['guard', 'pick', 'night'])
    for (let i = 0; i < 14; i++) { const r = of(addDays('2027-01-04', i)); expect(r.find((x) => x[0] === 'guard')![1]).toEqual([112, 113, 114]); expect(r.find((x) => x[0] === 'night')![1]).toEqual([67, 32, 109]) }
  })
  it('picks another one each day, until all have come', () => { const list = all.filter((s) => s.when === 'any').length; expect(new Set(Array.from({ length: list }, (_, i) => of(addDays('2027-01-04', i)).find((x) => x[0] === 'pick')![1][0])).size).toBe(list) })
})
describe('the lives of the prophets', () => {
  const list = read<Story[]>('prophets')
  it('tells every story once before it starts again, and never the same prophet two days in a row', () => {
    expect(new Set(mixed(list).map((s) => s.id)).size).toBe(list.length)
    for (let i = 0; i < list.length * 2; i++) { const a = prophetOf(list, addDays('2027-01-01', i)), b = prophetOf(list, addDays('2027-01-01', i + 1)); expect([a.id, a.kind !== b.kind]).toEqual([a.id, true]) }
  })
  it('gives another story, never the same one', () => { for (const r of [0, 0.3, 0.999]) for (const s of list) expect(another(list, s.id, () => r).id).not.toBe(s.id) })
  it('takes every story from the Quran', () => { expect(list.length).toBe(33); for (const s of list) expect([s.id, /^Quran \d+:\d+/.test(s.quote.ref), !!s.quote.ar]).toEqual([s.id, true, true]) })
})
describe('the word that is being read', () => {
  it('has a time for every Arabic word and a piece of the pronunciation for each', () => {
    let n = 0
    for (const f of readdirSync('src/data/surah')) for (const [i, v] of read<Verse[]>(`surah/${f.replace('.json', '')}`).entries()) {
      const words = v.ar.split(/\s+/).length, p = pieces(v), where = [f, i + 1]; n++
      expect([where, v.t!.length, p.length, p.every(Boolean)]).toEqual([where, words, words, true]); expect([where, p.join(' ')]).toEqual([where, v.la]); expect([where, v.t!.every((x, j, a) => !j || x >= a[j - 1])]).toEqual([where, true])
    }
    expect(n).toBeGreaterThan(490)
  })
  it('finds the word by time', () => { const t = [60, 620, 1320, 2460]; expect([0, 60, 619, 620, 2459, 2460, 99999].map((ms) => wordAt(ms, t))).toEqual([-1, 0, 0, 1, 2, 3, 3]); expect(wordAt(5, [])).toBe(-1) })
  it('uses the first verse of the Quran for Bismillah', () => { const v = read<Verse[]>('surah/1')[0]; expect(BISMILLAH).toEqual({ ar: v.ar, la: v.la, t: v.t }) })
})
