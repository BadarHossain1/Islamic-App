import { useEffect, useSyncExternalStore } from 'react'
import { PRAYER_BN, PRAYER_NAME, type PrayerId } from '../../shared/prayer'
import * as time from '../../shared/time'
import { getState, set, useStore } from './store'

// English is written in the pages themselves. The Bangla for each English sentence is in src/lang/bn.ts,
// and it is only loaded when someone picks Bangla. A test checks that no sentence is missing.
let now: time.Lang = 'en', words: Record<string, string> = {}
const subs = new Set<() => void>()
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export const lang = () => now
/** Before someone has chosen, we follow the language of the phone. */
const wanted = (): time.Lang => getState().lang ?? (/^bn/i.test(navigator.language) ? 'bn' : 'en')
export async function loadLang() {
  const want = wanted()
  if (want === 'bn') { try { words = (await import('../lang/bn')).default } catch { return } } // no internet on the first try: stay in English
  now = want; document.documentElement.lang = want; subs.forEach((f) => f())
}
export const setLang = (l: time.Lang) => set({ lang: l })
/** The app draws itself again when this changes. */
export function useLang() {
  const chosen = useStore((s) => s.lang)
  useEffect(() => { if (wanted() !== now) loadLang() }, [chosen])
  return useSyncExternalStore(listen, lang)
}

/** The sentence in the chosen language. {name} is filled in, and numbers become Bangla numbers. */
export function t(text: string, fill?: Record<string, string | number>): string {
  const s = now === 'bn' ? (words[text] ?? text) : text
  return fill ? s.replace(/\{(\w+)\}/g, (_, k) => (typeof fill[k] === 'number' ? num(fill[k]) : String(fill[k]))) : s
}
/** Marks a sentence that is written in a list and goes through t() later, so the test can find it. */
export const k = <T extends string>(text: T) => text
export const num = (x: string | number) => time.digits(x, now)
export const prayer = (id: PrayerId) => (now === 'bn' ? PRAYER_BN : PRAYER_NAME)[id]
/** A time or a date must never break over two lines */
const whole = (s: string) => s.replace(/ /g, '\u00a0')
export const clock = (ms: number) => whole(time.clock(ms, now))
export const hm = (ms: number) => time.hm(ms, now)
/** "Friday 8 January" */
export const longDate = (key: string) => `${time.weekday(key, now)}${now === 'bn' ? ',' : ''} ${whole(time.dayMonth(key, now))}`
export const weekday = (key: string) => time.weekday(key, now)
/** "1 h 12 min", "8 min" */
export function span(ms: number) {
  const m = Math.max(1, Math.ceil(ms / time.MIN)), h = Math.floor(m / 60)
  return [h && t('{n} h', { n: h }), (m % 60 || !h) && t('{n} min', { n: m % 60 })].filter(Boolean).join(' ')
}
