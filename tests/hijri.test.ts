import { describe, expect, it } from 'vitest'
import { DEFAULT_ALERTS, cleanPrefs, eventsForDay, type AlertPrefs } from '../shared/alerts'
import { cleanMoon, correct, fastsFor, hijri, hijriText, moonQuestion } from '../shared/hijri'
import { dayTimes } from '../shared/prayer'
import { MIN, addDays, at, dhaka } from '../shared/time'

const DHAKA = { lat: 23.8103, lon: 90.4125 }
const events = (key: string, p: Partial<AlertPrefs> = {}) => eventsForDay(key, DHAKA, { ...DEFAULT_ALERTS, ...p })
const ids = (key: string, p?: Partial<AlertPrefs>) => events(key, p).map((e) => e.id.slice(11))

describe('Islamic date', () => {
  // National Moon Sighting Committee: Rajab began on 11 December 2026. Islamic Foundation timetable: Ramadan from 9 February, Eid on 11 March if it has 30 days.
  it.each([['2026-12-11', '1 Rajab 1448'], ['2027-01-05', '26 Rajab 1448'], ['2027-02-09', '1 Ramadan 1448'], ['2027-03-10', '30 Ramadan 1448'], ['2027-03-11', '1 Shawwal 1448']])('%s is %s in Bangladesh', (key, text) => expect(hijriText(hijri(key))).toBe(text))
  it('every month has 29 or 30 days, and days never jump, for 15 years', () => {
    let last = hijri('2026-12-31')
    for (let k = addDays('2026-12-31', 1); k < '2042-01-01'; k = addDays(k, 1)) { const h = hijri(k); expect([29, 30]).toContain(h.days); expect(h.d).toBe(last.d === last.days ? 1 : last.d + 1); last = h }
  })
  it('asks about the moon only from the evening of the 29th to the next Maghrib', () => {
    expect(moonQuestion('2027-02-07', false)).toBeNull(); const q = moonQuestion('2027-02-07', true)!
    expect(q).toEqual({ id: '1448-9', m: 9, seen: '2027-02-08', notSeen: '2027-02-09' }); expect(moonQuestion('2027-02-08', false)).toEqual(q); expect(moonQuestion('2027-02-08', true)).toBeNull(); expect(moonQuestion('2027-02-07', true, { [q.id]: q.seen })).toBeNull()
  })
  it('moves the month to the answer, and later months stay close to the calendar', () => {
    expect(hijriText(hijri('2027-02-08', { '1448-9': '2027-02-08' }))).toBe('1 Ramadan 1448'); expect(hijriText(hijri('2027-03-10', { '1448-10': '2027-03-10' }))).toBe('1 Shawwal 1448')
    expect(hijri('2027-06-07', { '1448-9': '2027-02-08' })).toMatchObject({ m: 1, d: 1 })
  })
  it('moves the date by one day, up or down, on any day of the year', () => {
    for (let k = '2026-12-31'; k < '2028-03-01'; k = addDays(k, 1)) for (const by of [1, -1] as const) {
      const now = hijri(k), next = hijri(k, correct(k, by)), ok = by === 1 ? (next.d === now.d + 1 || (next.d === 1 && now.d >= 29)) : (next.d === now.d - 1 || (now.d === 1 && next.d >= 29)); expect([k, by, now.d, next.d, ok]).toEqual([k, by, now.d, next.d, true])
    }
  })
  it('throws away corrections that make no sense', () => { expect(cleanMoon({ '1448-9': '2027-02-08', '1448-10': '2027-06-01', x: 1, '1448-11': 'soon' })).toEqual({ '1448-9': '2027-02-08' }); expect(cleanMoon(null)).toEqual({}); expect(cleanMoon('x')).toEqual({}) })
})

describe('sunnah fasts', () => {
  it('knows the special days', () => {
    const find = (m: number, d: number) => { for (let k = '2027-03-01'; ; k = addDays(k, 1)) { const h = hijri(k); if (h.m === m && h.d === d) return k } }
    expect(fastsFor(find(12, 9)).fasts).toContain('arafah'); expect(fastsFor(find(1, 10)).fasts).toContain('ashura'); expect(fastsFor(find(1, 9)).fasts).toContain('ashura9'); expect(fastsFor(find(2, 14)).fasts).toContain('white'); expect(fastsFor(find(10, 5)).shawwal).toBe(true)
  })
  it('never offers a fast on Eid, on the three days after Eid al-Adha, or in Ramadan', () => {
    for (let k = '2027-01-01'; k < '2032-01-01'; k = addDays(k, 1)) {
      const h = hijri(k), f = fastsFor(k), closed = (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)
      expect([k, !!f.no]).toEqual([k, closed]); if (closed || h.m === 9) expect([k, f.fasts]).toEqual([k, []])
      if (!closed && h.m !== 9 && [1, 4].includes(dhaka(at(k, '12:00')).dow)) expect(f.fasts.length).toBeGreaterThan(0)
    }
  })
  it('reminds the evening before, only when asked to', () => {
    expect(ids('2027-01-03')).not.toContain('fast'); const e = events('2027-01-03', { fasts: { on: true, time: '20:30' } }).find((x) => x.id.endsWith(':fast'))!
    expect(e.at).toBe(at('2027-01-03', '20:30')); expect(e.body).toBe('It is Monday. Sehri ends at 5:20 am.'); expect(ids('2027-01-04', { fasts: { on: true, time: '20:30' } })).not.toContain('fast')
  })
})

describe('Ramadan alerts', () => {
  it('wakes for sehri, warns before it ends, and calls iftar at Maghrib without a second alert', () => {
    const day = dayTimes('2027-02-09', DHAKA), e = events('2027-02-09'), get = (id: string) => e.filter((x) => x.id === `2027-02-09:${id}`)
    expect(get('sehri')[0].at).toBe(day.sehriEnd - 60 * MIN); expect(get('sehri-end')[0].at).toBe(day.sehriEnd - 10 * MIN); expect(get('sehri-end')[0].body).toBe('Stop eating by 5:18 am.')
    expect(get('maghrib-start')).toHaveLength(1); expect(get('maghrib-start')[0].title).toBe('It is time for iftar'); expect(get('maghrib-start')[0].at).toBe(day.maghrib)
  })
  it('with the iftar alert off, the normal Maghrib alert comes back', () => expect(events('2027-02-09', { iftar: false }).filter((x) => x.id.endsWith('maghrib-start')).map((x) => x.title)).toEqual(['Maghrib time has started']))
  it('come only in Ramadan, also after a moon answer', () => {
    expect(ids('2027-02-08')).not.toContain('sehri'); expect(ids('2027-02-08', { moon: { '1448-9': '2027-02-08' } })).toContain('sehri')
    expect(ids('2027-03-10')).toContain('sehri'); expect(ids('2027-03-10', { moon: { '1448-10': '2027-03-10' } })).not.toContain('sehri')
  })
  it('asks for the moon news on the two evenings that matter', () => { expect(ids('2027-02-07')).toContain('moon'); expect(ids('2027-03-09')).toContain('moon'); expect(ids('2027-01-09')).not.toContain('moon'); expect(ids('2027-02-07', { sehri: 0, sehriEnd: false, iftar: false })).not.toContain('moon') })
  it('no two alerts share a name on one day, in a whole year', () => { for (let k = '2027-01-01'; k < '2028-01-01'; k = addDays(k, 1)) { const x = ids(k, { fasts: { on: true, time: '20:30' } }); expect(new Set(x).size).toBe(x.length) } })
  it('a phone saved before this version gets safe new settings', () => { const { moon, sehri, sehriEnd, iftar, fasts, lang, ...old } = DEFAULT_ALERTS; expect(cleanPrefs(old)).toEqual(DEFAULT_ALERTS) })
})
