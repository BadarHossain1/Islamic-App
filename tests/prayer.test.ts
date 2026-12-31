import { describe, expect, it } from 'vitest'
import { dayTimes, prayerNow, waqts } from '../shared/prayer'
import { at, clock, dhaka, pickDaily } from '../shared/time'
import districts from '../src/data/districts.json'
import official from './ramadan-2027-dhaka.json'

const DHAKA = { lat: 23.8103, lon: 90.4125 }
const mins = (a: number, b: number) => Math.abs(a - b) / 60000

describe('prayer times', () => {
  // Islamic Foundation Bangladesh, all 30 days of Ramadan 1448 for Dhaka: date, end of sehri, Fajr azan, iftar.
  // Copied from educatebd.com/islamic-foundation-ramadan-calendar; the first day was also reported by the Financial Express.
  it.each(official)('are safe and close to the official Dhaka table on %s', (key, sehri, azan, iftar) => {
    const d = dayTimes(key, DHAKA)
    expect(d.sehriEnd).toBeLessThanOrEqual(at(key, sehri)) // never eat longer than the official time
    expect(d.maghrib).toBeGreaterThanOrEqual(at(key, iftar)) // never break the fast early
    expect(mins(d.sehriEnd, at(key, sehri))).toBeLessThanOrEqual(1)
    expect(mins(d.maghrib, at(key, iftar))).toBeLessThanOrEqual(1)
    expect(mins(d.fajr, at(key, azan))).toBeLessThanOrEqual(1)
  })
  // Separate calculation from the Aladhan service (Karachi, Hanafi)
  it.each([['Dhaka', 23.8103, 90.4125, '05:19', '17:50'], ['Rajshahi', 24.3745, 88.6042, '05:26', '17:56'], ['Sylhet', 24.8949, 91.8687, '05:14', '17:43'], ['Khulna', 22.8456, 89.5403, '05:22', '17:54']])(
    'agree with Aladhan for %s', (_n, lat, lon, fajr, sunset) => {
      const d = dayTimes('2027-02-09', { lat, lon })
      expect(mins(d.dawn, at('2027-02-09', fajr))).toBeLessThanOrEqual(1)
      expect(mins(d.sunset, at('2027-02-09', sunset))).toBeLessThanOrEqual(1)
    })
  it('uses the later Hanafi Asr', () => expect(mins(dayTimes('2026-12-31', DHAKA).asr, at('2026-12-31', '15:46'))).toBeLessThanOrEqual(1))
  it('are in order for all 64 districts, in every season', () => {
    expect(districts).toHaveLength(64)
    for (const p of districts) for (const k of ['2027-01-01', '2027-03-21', '2027-06-21', '2027-09-23', '2027-12-21']) {
      const d = dayTimes(k, p)
      const list = [d.sehriEnd, d.dawn, d.fajr, d.sunrise, d.dhuhr, d.asr, d.sunset, d.maghrib, d.isha, d.midnight, d.nextDawn]
      expect(list).toEqual([...list].sort((a, b) => a - b))
      expect(dhaka(d.fajr).key).toBe(k)
    }
  })
})

describe('what prayer is it now', () => {
  const now = (t: string, key = '2027-02-09') => prayerNow(at(key, t), DHAKA)
  it('knows the current and next prayer', () => {
    expect(now('16:30').current?.id).toBe('asr'); expect(now('16:30').next.id).toBe('maghrib')
    expect(now('12:20').current?.id).toBe('dhuhr'); expect(now('05:30').current?.id).toBe('fajr')
  })
  it('has no current prayer between sunrise and Dhuhr', () => { expect(now('08:00').current).toBeNull(); expect(now('08:00').next.id).toBe('dhuhr') })
  it('after Isha, the next is tomorrow Fajr', () => { const n = now('21:00'); expect(n.current?.id).toBe('isha'); expect(n.next.day).toBe('2027-02-10') })
  it('after midnight, Isha belongs to the day before', () => { const n = now('01:00'); expect(n.late?.id).toBe('isha'); expect(n.late?.day).toBe('2027-02-08'); expect(n.next.day).toBe('2027-02-09') })
  it('between dawn and the Fajr azan, Isha is over', () => { const d = dayTimes('2027-02-09', DHAKA), n = prayerNow(d.dawn + 1000, DHAKA); expect(n.late).toBeNull(); expect(n.current).toBeNull(); expect(n.next.id).toBe('fajr') })
  it('Asr ends at real sunset, Maghrib starts after the safety margin', () => { const w = waqts(dayTimes('2027-02-09', DHAKA)); expect(w[3].start).toBeGreaterThan(w[2].end) })
})

describe('daily pick', () => {
  it('changes at midnight in Bangladesh', () => {
    const list = [...'abcdefg']; const before = at('2027-01-05', '23:59'); const after = before + 60000
    expect(pickDaily(list, dhaka(before).key)).not.toBe(pickDaily(list, dhaka(after).key))
  })
  it('starts at the first item and goes round', () => { expect(pickDaily([1, 2, 3], '2027-01-01')).toBe(1); expect(pickDaily([1, 2, 3], '2027-01-04')).toBe(1); expect(pickDaily([1, 2, 3], '2026-12-31')).toBe(3) })
  it('writes clear clock times', () => { expect(clock(at('2027-01-01', '00:05'))).toBe('12:05 am'); expect(clock(at('2027-01-01', '13:30'))).toBe('1:30 pm') })
})
