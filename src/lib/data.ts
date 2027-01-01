import { use } from 'react'
import { lang } from './lang'
import { overlay } from './overlay'
export interface Dua { id: string; groups: string[]; daily: boolean; title: string; ar: string; la: string; en: string; ref: string; times: number; audio: string; note?: string; why?: string; english?: boolean }
export interface Group { id: string; name: string; hint: string }
export interface Dhikr { id: string; ar: string; la: string; en: string; target: number; why: string; ref: string; audio: string }
export interface Hadith { id: string; ref: string; url: string; who: string; text: string }
export interface Story { id: string; kind: string; title: string; when: string; body: string; lesson: string; quote: { text: string; ar?: string; ref: string; url: string; english?: boolean } }
export interface Name { n: number; ar: string; la: string; en: string; live: string }
export interface Lesson { dua: string; hint: string; chunks: { ar: string; la: string; en: string }[] }
export interface SurahInfo { n: number; name: string; verses: number; when: 'night' | 'friday' | 'daily' | 'any'; title: string; why: string; ref: string }
/** `t`: when each Arabic word starts in the recitation, in milliseconds. `w`: how many words of the pronunciation belong to each, when that is not one. */
export interface Verse { ar: string; la: string; en: string; t?: number[]; w?: number[] }
export interface Hadeeth { who: string; text: string; ref: string; url: string }
export interface District { id: number; name: string; bn: string; lat: number; lon: number }

// The Bangla files have the same shape and order as the English ones, but hold only the fields that change.
// "english: true" marks a meaning for which we have no trusted Bangla, so the English stays.
const bangla = import.meta.glob<{ default: unknown }>('../data/bn/**/*.json')
/** Each file loads once per language, only when a page needs it. If the Bangla cannot load, we show the English. */
const once = <T,>(name: string, load: () => Promise<{ default: unknown }>) => {
  const p: { en?: Promise<T>; bn?: Promise<T> } = {}, en = () => (p.en ??= load().then((m) => m.default as T)), more = bangla[`../data/bn/${name}.json`]
  return () => (lang() === 'bn' && more ? (p.bn ??= Promise.all([en(), more().catch(() => undefined)]).then(([a, b]) => overlay(a, b?.default))) : en())
}
export const files = {
  duas: once<{ groups: Group[]; duas: Dua[] }>('duas', () => import('../data/duas.json')),
  dhikr: once<Dhikr[]>('dhikr', () => import('../data/dhikr.json')),
  hadith: once<Hadith[]>('hadith', () => import('../data/hadith.json')),
  stories: once<Story[]>('stories', () => import('../data/stories.json')),
  prophets: once<Story[]>('prophets', () => import('../data/prophets.json')),
  names: once<Name[]>('names', () => import('../data/names.json')),
  lessons: once<Lesson[]>('lessons', () => import('../data/lessons.json')),
  surahs: once<SurahInfo[]>('surahs', () => import('../data/surahs.json')),
  proofs: once<Record<string, Hadeeth>>('proofs', () => import('../data/proofs.json')),
  voice: once<Record<string, string>>('audio', () => import('../data/audio.json')),
}
const verseFiles = import.meta.glob<{ default: Verse[] }>('../data/surah/*.json')
const verses = new Map<number, () => Promise<Verse[]>>()
export function loadVerses(n: number) {
  const load = verseFiles[`../data/surah/${n}.json`]; if (load && !verses.has(n)) verses.set(n, once<Verse[]>(`surah/${n}`, load))
  return verses.get(n)?.() ?? NONE
}
const NONE: Promise<Verse[]> = Promise.resolve([])
type Files = { [K in keyof typeof files]: Awaited<ReturnType<(typeof files)[K]>> }
export const useData = <K extends keyof Files>(k: K): Files[K] => use(files[k]() as Promise<Files[K]>)
export const useVerses = (n: number) => use(loadVerses(n))
