import { use } from 'react'
export interface Dua { id: string; groups: string[]; daily: boolean; title: string; ar: string; la: string; en: string; ref: string; times: number; audio: string; note?: string; why?: string }
export interface Group { id: string; name: string; hint: string }
export interface Dhikr { id: string; ar: string; la: string; en: string; target: number; why: string; ref: string; audio: string }
export interface Hadith { id: string; ref: string; url: string; who: string; text: string }
export interface Story { id: string; kind: string; title: string; when: string; body: string; lesson: string; quote: { text: string; ar?: string; ref: string; url: string } }
export interface Name { n: number; ar: string; la: string; en: string; live: string }
export interface Lesson { dua: string; hint: string; chunks: { ar: string; la: string; en: string }[] }
export interface SurahInfo { n: number; name: string; verses: number; when: 'night' | 'friday' | 'daily' | 'any'; title: string; why: string; ref: string }
export interface Verse { ar: string; la: string; en: string }
export interface Hadeeth { who: string; text: string; ref: string; url: string }
export interface District { id: number; name: string; bn: string; lat: number; lon: number }

// Each file loads once, only when a page needs it.
const once = <T,>(load: () => Promise<{ default: unknown }>) => { let p: Promise<T> | undefined; return () => (p ??= load().then((m) => m.default as T)) }
export const files = {
  duas: once<{ groups: Group[]; duas: Dua[] }>(() => import('../data/duas.json')),
  dhikr: once<Dhikr[]>(() => import('../data/dhikr.json')),
  hadith: once<Hadith[]>(() => import('../data/hadith.json')),
  stories: once<Story[]>(() => import('../data/stories.json')),
  names: once<Name[]>(() => import('../data/names.json')),
  lessons: once<Lesson[]>(() => import('../data/lessons.json')),
  surahs: once<SurahInfo[]>(() => import('../data/surahs.json')),
  proofs: once<Record<string, Hadeeth>>(() => import('../data/proofs.json')),
  voice: once<Record<string, string>>(() => import('../data/audio.json')),
}
const verseFiles = import.meta.glob<{ default: Verse[] }>('../data/surah/*.json')
const verseCache = new Map<number, Promise<Verse[]>>()
export function loadVerses(n: number) {
  let p = verseCache.get(n)
  if (!p) verseCache.set(n, (p = verseFiles[`../data/surah/${n}.json`]?.().then((m) => m.default) ?? Promise.resolve([])))
  return p
}
type Files = { [K in keyof typeof files]: Awaited<ReturnType<(typeof files)[K]>> }
export const useData = <K extends keyof Files>(k: K): Files[K] => use(files[k]() as Promise<Files[K]>)
export const useVerses = (n: number) => use(loadVerses(n))
