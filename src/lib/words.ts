import type { Verse } from './data'

/** Which word is being read: the last one that has started. -1 before the first. */
export function wordAt(ms: number, starts: number[]) { let lo = 0, hi = starts.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (starts[mid] <= ms) lo = mid + 1; else hi = mid } return lo - 1 }
/** Words of the pronunciation, put together so that there is one piece for each Arabic word. */
export function pieces(v: Pick<Verse, 'la' | 't' | 'w'>): string[] { const n = v.la.split(/\s+/); let i = 0; return v.t!.map((_, j) => { const size = v.w?.[j] ?? 1; i += size; return n.slice(i - size, i).join(' ') }) }
/** The same words, pronunciation and times as verse 1 of Al-Fatihah. A test checks that. */
export const BISMILLAH = { ar: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', la: 'Bismi Allahi alrrahmani alrraheemi', t: [60, 620, 1320, 2460] }
