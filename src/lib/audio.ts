import { useSyncExternalStore } from 'react'
import { files } from './data'
import { t } from './lang'
import { getState } from './store'

export interface Part { url: string; lang: 'ar' | 'en'; verse?: number }
export interface Track { id: string; title: string; sub: string; ar: Part[]; en: Part[]; from?: number; onEnd?: () => void }
interface Player { track: Track | null; list: Part[]; i: number; status: 'idle' | 'loading' | 'playing' | 'paused' | 'error'; repeat: boolean; slow: boolean }

let p: Player = { track: null, list: [], i: 0, status: 'idle', repeat: false, slow: false }
const subs = new Set<() => void>()
const put = (c: Partial<Player>) => { p = { ...p, ...c }; subs.forEach((f) => f()) }
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const usePlayer = <T,>(pick: (p: Player) => T) => useSyncExternalStore(listen, () => pick(p))

let el: HTMLAudioElement | undefined, ahead: HTMLAudioElement | undefined
function audio() {
  if (el) return el
  el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'
  el.onplaying = () => put({ status: 'playing' }); el.onwaiting = () => put({ status: 'loading' })
  el.onpause = () => { if (el && !el.ended && p.status !== 'error') put({ status: 'paused' }) }
  el.onerror = () => { if (p.track) put({ status: 'error' }) }
  el.onended = next
  return el
}
function start(i: number) {
  const a = audio(), part = p.list[i]
  put({ i, status: 'loading' }); a.src = part.url; a.playbackRate = a.defaultPlaybackRate = p.slow && part.lang === 'ar' ? 0.75 : 1
  a.play().catch((e) => { if (e?.name !== 'AbortError') put({ status: e?.name === 'NotAllowedError' ? 'paused' : 'error' }) })
  // get the next verse ready, so there is no gap
  if (p.list[i + 1]) { ahead ??= new Audio(); ahead.crossOrigin = 'anonymous'; ahead.preload = 'auto'; ahead.src = p.list[i + 1].url }
}
function next() {
  if (p.i + 1 < p.list.length) return start(p.i + 1)
  p.track?.onEnd?.()
  if (p.repeat) start(0); else put({ track: null, list: [], i: 0, status: 'idle' })
}
export function play(track: Track) {
  const list = [...track.ar, ...(getState().english ? track.en : [])]; if (!list.length) return
  put({ track, list }); start(track.from ?? 0)
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.sub, artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] })
    navigator.mediaSession.setActionHandler('play', resume); navigator.mediaSession.setActionHandler('pause', pause)
    navigator.mediaSession.setActionHandler('nexttrack', list.length > 1 ? () => { if (p.i + 1 < p.list.length) start(p.i + 1) } : null)
    navigator.mediaSession.setActionHandler('previoustrack', list.length > 1 ? () => start(Math.max(0, p.i - 1)) : null)
  }
}
/** Where the sound is now, in milliseconds */
export const position = () => (el?.currentTime ?? 0) * 1000
export const pause = () => audio().pause()
export const resume = () => { if (p.status === 'error') start(p.i); else audio().play().catch(() => put({ status: 'error' })) }
export const toggle = () => (p.status === 'playing' || p.status === 'loading' ? pause() : resume())
export const stop = () => { put({ track: null, list: [], i: 0, status: 'idle' }); el?.pause() }
export const setRepeat = (repeat: boolean) => put({ repeat })
export function setSlow(slow: boolean) { put({ slow }); if (el && p.list[p.i]) el.playbackRate = slow && p.list[p.i].lang === 'ar' ? 0.75 : 1 }

const pad = (n: number) => String(n).padStart(3, '0')
export const verseUrl = (s: number, v: number) => `https://everyayah.com/data/Alafasy_128kbps/${pad(s)}${pad(v)}.mp3`
const voice = async (key: string, lang: 'ar' | 'en'): Promise<Part[]> => { const h = (await files.voice())[key]; return h ? [{ url: `/audio/${h}.mp3`, lang }] : [] }
/** A surah that is read from its first verse starts with Bismillah. In Al-Fatihah it is already verse 1. */
const verses = (s: number, from: number, to: number): Part[] => [...(from === 1 && to > 1 && s !== 1 ? [{ url: verseUrl(1, 1), lang: 'ar' as const, verse: 0 }] : []), ...Array.from({ length: to - from + 1 }, (_, i) => ({ url: verseUrl(s, from + i), lang: 'ar' as const, verse: from + i }))]
/** Real recordings come from their own sites. Only "tts" is our computer voice. */
async function arabic(audioRef: string, key: string): Promise<Part[]> {
  const [kind, a, b] = audioRef.split(':')
  if (kind === 'hisn') return [{ url: `https://www.hisnmuslim.com/audio/ar/${a}.mp3`, lang: 'ar' }]
  if (kind === 'quran') { const [x, y] = b.split('-').map(Number); return verses(+a, x, y || x) }
  return voice(key, 'ar')
}
export const playDua = async (d: { id: string; title: string; audio: string }, onEnd?: () => void) => play({ id: d.id, title: d.title, sub: t('Dua'), ar: await arabic(d.audio, `ar:${d.id}`), en: await voice(`dua:${d.id}`, 'en'), onEnd })
export const playDhikr = async (d: { id: string; la: string; audio: string }) => play({ id: `dhikr-${d.id}`, title: d.la, sub: t('Tasbeeh'), ar: await arabic(d.audio, `ar:dhikr-${d.id}`), en: [] })
/** Things that are read in English only (or the names, which have their Arabic inside). */
export const playVoice = async (key: string, title: string, sub: string) => play({ id: key, title, sub, ar: await voice(key, 'en'), en: [] })
export const playSurah = (n: number, name: string, count: number, from = 1, onEnd?: () => void) =>
  play({ id: `surah-${n}`, title: t('Surah {name}', { name }), sub: t('Mishary Alafasy'), ar: verses(n, 1, count), en: [], from: from === 1 ? 0 : from - (n === 1 ? 1 : 0), onEnd })
