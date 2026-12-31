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
  it('counts days in a row with all five prayers', async () => {
    const s = await fresh(); const all = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
    for (const k of ['2027-01-01', '2027-01-02', '2027-01-03']) for (const p of all) s.togglePrayer(p, k)
    expect(s.streak(s.getState(), '2027-01-04')).toBe(3); s.togglePrayer('fajr', '2027-01-04'); expect(s.streak(s.getState(), '2027-01-04')).toBe(3)
    expect(s.streak(s.getState(), '2027-01-06')).toBe(0)
  })
  it('spaces out reviews, and starts again when forgotten', async () => {
    const s = await fresh(); s.reviewed('d', true); expect(s.getState().lessons.d.level).toBe(0); s.reviewed('d', true); expect(s.getState().lessons.d.level).toBe(1); s.reviewed('d', false); expect(s.getState().lessons.d.level).toBe(0)
  })
  it('survives broken saved data', async () => { mem.set('islamic-app', '{oops'); const s = await fresh(); expect(s.getState().v).toBe(1) })
})
