import { describe, expect, it } from 'vitest'
import { DEFAULT_ALERTS, cleanPrefs, dueAlerts, eventsForDay } from '../shared/alerts'
import { dayTimes } from '../shared/prayer'
import { MIN, at } from '../shared/time'

const DHAKA = { lat: 23.8103, lon: 90.4125 }, KEY = '2027-02-10', FRIDAY = '2027-02-12'
const ids = (k = KEY, p = DEFAULT_ALERTS) => eventsForDay(k, DHAKA, p).map((e) => e.id.slice(11))

describe('alerts', () => {
  it('sends start and minutes-left for all five prayers', () => {
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) expect(ids()).toEqual(expect.arrayContaining([`${p}-start`, `${p}-left`]))
  })
  it('says exactly how many minutes are left, at the right moment', () => {
    const d = dayTimes(KEY, DHAKA); const e = eventsForDay(KEY, DHAKA, DEFAULT_ALERTS).find((x) => x.id.endsWith('asr-left'))!
    expect(e.at).toBe(d.sunset - 20 * MIN); expect(e.title).toBe('Asr ends in 20 minutes')
  })
  it('sends Al-Kahf only on Friday', () => { expect(ids(FRIDAY)).toContain('kahf'); expect(ids(KEY)).not.toContain('kahf') })
  it('respects every switch', () => {
    const off = cleanPrefs({ start: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false }, left: 0, morning: false, evening: false, sleep: { on: false }, surah: { on: false }, kahf: { on: false }, learn: { on: false }, sehri: 0, sehriEnd: false, iftar: false })
    expect(ids(FRIDAY, off)).toEqual([])
  })
  it('minute by minute, a whole day sends every alert once, with no doubles', () => {
    const sent: string[] = []; const start = at(FRIDAY, '00:00')
    for (let t = start; t < start + 1440 * MIN; t += MIN) sent.push(...dueAlerts(t, t + MIN, DHAKA, DEFAULT_ALERTS).map((e) => e.id))
    expect(new Set(sent).size).toBe(sent.length); expect(sent.sort()).toEqual(eventsForDay(FRIDAY, DHAKA, DEFAULT_ALERTS).map((e) => e.id).sort())
  })
  it('stays quiet about a prayer that is already done', () => {
    const d = dayTimes(KEY, DHAKA); const t = d.sunset - 20 * MIN
    expect(dueAlerts(t - MIN, t, DHAKA, DEFAULT_ALERTS).map((e) => e.id)).toContain(`${KEY}:asr-left`)
    expect(dueAlerts(t - MIN, t, DHAKA, DEFAULT_ALERTS, [`${KEY}:asr`]).map((e) => e.id)).not.toContain(`${KEY}:asr-left`)
  })
  it('turns bad input into safe settings', () => { const p = cleanPrefs({ left: 999, sleep: { on: true, time: '99:99' }, start: 'x' }); expect(p.left).toBe(20); expect(p.sleep.time).toBe('22:30'); expect(p.start.fajr).toBe(true); expect(cleanPrefs(null)).toEqual(DEFAULT_ALERTS) })
})
