import { beforeEach, describe, expect, it, vi } from 'vitest'
const mem = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v) })
vi.stubGlobal('addEventListener', () => {})
beforeEach(() => { mem.clear(); vi.resetModules() })
const fresh = () => import('../src/lib/store')

describe('saved data', () => {
  it('counts 33 beads, starts round 2, and is still there after reopening', async () => {
    let s = await fresh(); const ends = Array.from({ length: 34 }, () => s.countBead('x', 33))
    expect(ends.filter(Boolean)).toHaveLength(1); expect(ends[32]).toBe(true); expect(s.getState().beads.x).toEqual({ count: 1, rounds: 1, total: 34 })
    vi.resetModules(); s = await fresh(); expect(s.getState().beads.x.total).toBe(34)
  })
  it('counts to another number when asked, and keeps the beads that still fit', async () => {
    let s = await fresh(); expect(s.goalsFor(33)).toEqual([33, 100, 200, 500, 1000]); expect(s.goalsFor(34)).toEqual([34, 33, 100, 200, 500, 1000])
    for (let i = 0; i < 60; i++) s.countBead('x', 100); s.setGoal('x', 1000, 100); expect(s.getState().beads.x).toEqual({ count: 60, rounds: 0, total: 60 }); expect(s.getState().goals).toEqual({ x: 1000 })
    s.setGoal('x', 33, 100); expect(s.getState().beads.x.count).toBe(27); vi.resetModules(); s = await fresh(); expect(s.getState().goals).toEqual({ x: 33 }); s.setGoal('x', 100, 100); expect(s.getState().goals).toEqual({})
    const { clean } = await import('../src/lib/state'); expect(clean({ goals: { a: 200, b: 7, c: '100', d: 1e9 } }).goals).toEqual({ a: 200 })
  })
  it('counts days in a row with all five prayers', async () => {
    const s = await fresh(); const all = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
    for (const k of ['2027-01-01', '2027-01-02', '2027-01-03']) for (const p of all) s.togglePrayer(p, k)
    expect(s.streak(s.getState(), '2027-01-04')).toBe(3); s.togglePrayer('fajr', '2027-01-04'); expect(s.streak(s.getState(), '2027-01-04')).toBe(3)
    expect(s.streak(s.getState(), '2027-01-06')).toBe(0)
  })
  it('spaces out reviews, and starts again when forgotten', async () => {
    const s = await fresh(); s.reviewed('d', true); expect(s.getState().lessons.d.level).toBe(0); s.reviewed('d', true); expect(s.getState().lessons.d.level).toBe(1); s.reviewed('d', false); expect(s.getState().lessons.d.level).toBe(0)
  })
  it('never keeps a bad value, and never loses a good one', async () => {
    const { clean } = await import('../src/lib/state')
    const bad = clean({ v: 1, lang: 'xx', theme: 7, size: 99, beads: { a: null, b: { count: -4, total: 'x' } }, days: { nope: {}, '2027-02-31': {}, '2027-01-08': { prayers: ['fajr', 'x'], reps: { a: 'b', c: 2 } } }, names: [1, 1, 200], lessons: { d: { level: 77, due: '2027-01-09' }, e: 1 }, fasts: { '2027-02-09': 'yes', '2027-02-10': 'maybe' }, owed: { fajr: { left: -3 }, lunch: { left: 1 } }, quiz: { week: 'x' }, zakat: { cash: 5, by: 'tin', day: { m: 13, d: 1 } }, moon: 'x' })
    expect(bad).toMatchObject({ lang: null, theme: 'auto', size: 1, names: [1], quiz: null, moon: {}, fasts: { '2027-02-09': 'yes' }, owed: { fajr: { left: 0, made: 0 } } }); expect(bad.days).toEqual({ '2027-01-08': { prayers: ['fajr'], done: [], reps: { c: 2 }, tasbih: 0 } })
    expect(bad.lessons).toEqual({ d: { level: 5, due: '2027-01-09' } }); expect(bad.zakat).toMatchObject({ cash: '', by: 'silver', day: null }); expect(clean(bad)).toEqual(bad); expect(Object.keys(bad.fasts)).toEqual(['2027-02-09'])
  })
  it('moves everything to a new phone, except that alerts belong to one phone', async () => {
    let s = await fresh(); s.set({ alertsOn: true, district: 47, moon: { '1448-9': '2027-02-08' } }); s.countBead('x', 33); s.toggleFav('fast-open'); s.markFast('2027-02-09', 'owed'); s.reviewed('d', true)
    const text = JSON.stringify(s.packed()), { alertsOn, ...old } = s.getState(); expect(text).not.toContain('alertsOn')
    mem.clear(); vi.resetModules(); s = await fresh(); const got = s.unpack(text)!; expect(got.data).toEqual({ ...old, alertsOn: false })
  })
  it('says no to a file that is not ours', async () => { const s = await fresh(); for (const x of ['', '{', '[]', 'null', '{"app":"noor"}', '{"app":"other","data":{"v":1}}']) expect(s.unpack(x)).toBeNull() })
  it('a day counted as missed is taken off again when it was fasted after all', async () => {
    const s = await fresh(), left = () => s.getState().owed.fasts?.left ?? 0
    s.markFast('2027-02-09', 'no'); expect(left()).toBe(0); s.markFast('2027-02-09', 'owed'); s.markFast('2027-02-09', 'owed'); expect(left()).toBe(1); s.markFast('2027-02-09', 'yes'); expect(left()).toBe(0); expect(s.getState().fasts).toEqual({ '2027-02-09': 'yes' }); s.markFast('2027-02-09', null); expect(s.getState().fasts).toEqual({})
  })
  it('survives broken saved data', async () => { mem.set('islamic-app', '{oops'); const s = await fresh(); expect(s.getState().v).toBe(1) })
})
