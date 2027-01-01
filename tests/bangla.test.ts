import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { digits } from '../shared/time'
import { books } from '../src/lang/bn'
import type { Dhikr, Dua, Group, Hadeeth, Hadith, Lesson, Name, Story, SurahInfo, Verse } from '../src/lib/data'
import { overlay } from '../src/lib/overlay'

const read = <T,>(f: string): T => JSON.parse(readFileSync(`src/data/${f}.json`, 'utf8'))
/** The English file, the Bangla file, and what a Bangla reader gets */
const both = <T,>(f: string) => { const en = read<T>(f), bn = read<T>(`bn/${f}`); return { en, bn, all: overlay(en, bn) } }
const latin = /[A-Za-z]{2,}/
const duas = both<{ groups: Group[]; duas: Dua[] }>('duas'), stories = both<Story[]>('stories'), prophets = both<Story[]>('prophets'), hadith = both<Hadith[]>('hadith'), names = both<Name[]>('names'), lessons = both<Lesson[]>('lessons'), surahs = both<SurahInfo[]>('surahs'), dhikr = both<Dhikr[]>('dhikr'), proofs = both<Record<string, Hadeeth>>('proofs')

describe('Bangla content', () => {
  it('has the same items in the same order', () => {
    const ids = (x: { id: string }[]) => x.map((y) => y.id)
    expect(ids(duas.bn.duas)).toEqual(ids(duas.en.duas)); expect(ids(duas.bn.groups)).toEqual(ids(duas.en.groups)); expect(ids(stories.bn)).toEqual(ids(stories.en)); expect(ids(prophets.bn)).toEqual(ids(prophets.en)); expect(ids(hadith.bn)).toEqual(ids(hadith.en)); expect(ids(dhikr.bn)).toEqual(ids(dhikr.en))
    expect(names.bn.map((n) => n.n)).toEqual(names.en.map((n) => n.n)); expect(surahs.bn.map((n) => n.n)).toEqual(surahs.en.map((n) => n.n)); expect(lessons.bn.map((l) => l.dua)).toEqual(lessons.en.map((l) => l.dua)); expect(Object.keys(proofs.bn)).toEqual(Object.keys(proofs.en))
  })
  it('shows no English, except the two meanings that are marked', () => {
    const seen: [string, string | undefined][] = [
      ...duas.all.groups.flatMap((g): [string, string][] => [[g.id, g.name], [g.id, g.hint]]),
      ...duas.all.duas.flatMap((d): [string, string | undefined][] => [[d.id, d.title], [d.id, d.la], [d.id, d.note], [d.id, d.why], ...(d.english ? [] : [[d.id, d.en] as [string, string]])]),
      ...dhikr.all.flatMap((d): [string, string][] => [[d.id, d.la], [d.id, d.en], [d.id, d.why]]), ...hadith.all.flatMap((h): [string, string][] => [[h.id, h.who], [h.id, h.text]]),
      ...[...stories.all, ...prophets.all].flatMap((s): [string, string][] => [[s.id, s.kind], [s.id, s.title], [s.id, s.when], [s.id, s.body], [s.id, s.lesson], ...(s.quote.english ? [] : [[s.id, s.quote.text] as [string, string]])]),
      ...names.all.flatMap((n): [string, string][] => [[n.la, n.la], [n.la, n.en], [n.la, n.live]]), ...lessons.all.flatMap((l): [string, string][] => [[l.dua, l.hint], ...l.chunks.flatMap((c): [string, string][] => [[l.dua, c.la], [l.dua, c.en]])]),
      ...surahs.all.flatMap((s): [string, string][] => [[s.name, s.name], [s.name, s.title], [s.name, s.why]]), ...Object.entries(proofs.all).flatMap(([id, p]): [string, string][] => [[id, p.who], [id, p.text]]),
    ]
    expect(seen.length).toBeGreaterThan(1500); expect(seen.filter(([, x]) => x && latin.test(x))).toEqual([]); expect(seen.filter(([, x]) => x !== undefined && !x)).toEqual([])
    expect(duas.all.duas.filter((d) => d.english).map((d) => d.id)).toEqual(['masjid-out']); expect(stories.all.filter((s) => s.quote.english).map((s) => s.id)).toEqual(['funeral'])
  })
  it('has every verse of every surah', () => {
    const files = readdirSync('src/data/surah'); expect(readdirSync('src/data/bn/surah')).toEqual(files)
    for (const f of files) { const { en, all } = both<Verse[]>(`surah/${f.replace('.json', '')}`); expect(all.length).toBe(en.length); all.forEach((v, i) => { expect([f, i, latin.test(v.en), v.en.length > 3]).toEqual([f, i, false, true]); expect([v.ar, v.la]).toEqual([en[i].ar, en[i].la]) }) }
  })
  it('has no footnotes, publisher notes or broken text', () => {
    const text = [...duas.all.duas.filter((d) => !d.english).map((d) => d.en), ...hadith.all.map((h) => h.text), ...[...stories.all, ...prophets.all].filter((s) => !s.quote.english).map((s) => s.quote.text), ...Object.values(proofs.all).map((p) => p.text)]
    for (const x of text) { expect(x).not.toMatch(/\[[০-৯\d]+\]|ফাউন্ডেশন|প্রকাশনী|হাঃ|\.{4}|\(\s*\)| [।,;]|।।|�/); expect(x).toMatch(/[।!?][’”"')\]]*$/); expect(x.normalize('NFC')).toBe(x) }
  })
  it('shows every source in Bangla', () => {
    const refs = new Set([...duas.all.duas.flatMap((d) => d.ref.split('; ')), ...dhikr.all.map((d) => d.ref), ...hadith.all.map((h) => h.ref), ...[...stories.all, ...prophets.all].map((s) => s.quote.ref), ...surahs.all.flatMap((s) => s.ref.split('; ')), ...Object.values(proofs.all).map((p) => p.ref)])
    const say = (r: string) => digits(books.reduce((s, [en, bn]) => s.replaceAll(en, bn), r), 'bn')
    expect(refs.size).toBeGreaterThan(150); expect([...refs].map(say).filter((r) => /[A-Za-z0-9`]/.test(r))).toEqual([]); expect(say('Sahih al-Bukhari 6306')).toBe('সহিহ বুখারি ৬৩০৬')
  })
  it('has a Bangla voice for every item that has Bangla words, and every sound file is there', () => {
    const { en, bn } = both<Record<string, string>>('audio'), spoken = Object.keys(en).filter((k) => !k.startsWith('ar:'))
    expect(spoken.filter((k) => !bn[k])).toEqual(['dua:masjid-out']); expect(Object.keys(bn).filter((k) => !en[k] || en[k] === bn[k])).toEqual([])
    const files = new Set([...Object.values(en), ...Object.values(bn)]); expect([...files].filter((f) => !existsSync(`public/audio/${f}.mp3`))).toEqual([]); expect(readdirSync('public/audio').length).toBe(files.size)
  })
  it('gives different words to every quiz answer', () => { for (const list of [names.all.map((n) => n.en), stories.all.map((s) => s.lesson), lessons.all.map((l) => duas.all.duas.find((d) => d.id === l.dua)!.title)]) expect(new Set(list).size).toBe(list.length) })
  it('finds duas with the words the search box suggests', () => { for (const w of ['বৃষ্টি', 'সফর', 'কবর', 'ঋণ', 'অসুখ']) expect([w, duas.all.duas.some((d) => `${d.title} ${d.en} ${d.la} ${d.groups.map((g) => duas.all.groups.find((x) => x.id === g)!).map((g) => `${g.name} ${g.hint}`).join(' ')}`.normalize('NFD').includes(w.normalize('NFD')))]).toEqual([w, true]) })
})
