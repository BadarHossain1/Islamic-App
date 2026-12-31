import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_ALERTS, cleanPrefs, eventsForDay } from '../shared/alerts'
import { at, clock, dayMonth, digits, weekday } from '../shared/time'
import bn from '../src/lang/bn'

const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]))
/** Every sentence inside t('...') or k('...'), and every error the server can send. */
function sentences() {
  const out = new Set<string>()
  for (const f of [...files('src').filter((f) => /\.tsx?$/.test(f) && !f.includes('bn.ts')), 'server/handlers.ts'])
    for (const m of readFileSync(f, 'utf8').matchAll(f.startsWith('server') ? /\bfail\(\s*('(?:[^'\\]|\\.)*')/g : /(?<![\w.])[tk]\(\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)) out.add(new Function(`return ${m[1]}`)())
  return [...out]
}
const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort()

describe('Bangla', () => {
  const all = sentences()
  it('has every sentence of the app', () => { expect(all.length).toBeGreaterThan(280); expect(all.filter((s) => !bn[s])).toEqual([]) })
  it('has nothing left over from old screens', () => expect(Object.keys(bn).filter((s) => !all.includes(s))).toEqual([]))
  it('fills in the same names and numbers', () => { for (const [en, x] of Object.entries(bn)) expect([en, holes(x)]).toEqual([en, holes(en)]) })
  it('has no long English left in it', () => expect(Object.values(bn).filter((s) => /[a-z]{3,} [a-z]{3,} [a-z]{3,}/i.test(s.replace(/"[^"]*"/g, '')))).toEqual([]))
  it('never calls t() with a sentence built on the spot, which could not be found here', () => { for (const f of files('src').filter((f) => /\.tsx?$/.test(f))) expect([f, /(?<![\w.])[tk]\(\s*`/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]) })
  it('says times the way people say them', () => {
    const say = (x: string) => clock(at('2027-02-09', x), 'bn')
    expect([say('00:05'), say('05:18'), say('08:00'), say('12:15'), say('16:05'), say('17:52'), say('19:10')]).toEqual(['রাত ১২:০৫', 'ভোর ৫:১৮', 'সকাল ৮:০০', 'দুপুর ১২:১৫', 'বিকাল ৪:০৫', 'সন্ধ্যা ৫:৫২', 'রাত ৭:১০'])
    expect(`${weekday('2027-01-08', 'bn')}, ${dayMonth('2027-01-08', 'bn')}`).toBe('শুক্রবার, ৮ জানুয়ারি'); expect(digits(33, 'bn')).toBe('৩৩')
  })
  it('alerts come in the chosen language, at the same moments', () => {
    const place = { lat: 23.8103, lon: 90.4125 }, en = eventsForDay('2027-01-08', place, DEFAULT_ALERTS), b = eventsForDay('2027-01-08', place, { ...DEFAULT_ALERTS, lang: 'bn' })
    expect(b.map((e) => [e.id, e.at])).toEqual(en.map((e) => [e.id, e.at])); for (const e of b) expect(e.title + e.body).not.toMatch(/[A-Za-z0-9]/)
    expect(b.find((e) => e.id.endsWith('asr-start'))!.title).toBe('আসরের ওয়াক্ত শুরু হয়েছে'); expect(cleanPrefs({ lang: 'xx' }).lang).toBe('en')
  })
})
