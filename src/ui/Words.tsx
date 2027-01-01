import { useEffect, useRef, useState } from 'react'
import { position } from '../lib/audio'
import type { Verse } from '../lib/data'
import { useStore } from '../lib/store'
import { pieces, wordAt } from '../lib/words'

function useWord(starts: number[]) {
  const [i, setI] = useState(-1)
  useEffect(() => { let raf = 0; const look = () => { setI(wordAt(position(), starts)); raf = requestAnimationFrame(look) }; look(); return () => cancelAnimationFrame(raf) }, [starts])
  return i
}
/** The verse that is being read now. The word we hear is marked in the Arabic and in the pronunciation, and what was read keeps a colour. */
export function LiveVerse({ v }: { v: Pick<Verse, 'ar' | 'la'> & { t: number[]; w?: number[] } }) {
  const i = useWord(v.t), latin = useStore((s) => s.latin), word = useRef<HTMLSpanElement>(null)
  // in a long verse the word can leave the screen
  useEffect(() => { const el = word.current; if (i < 1 || !el) return; const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 170) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [i])
  const row = (words: string[], ref: boolean) => words.flatMap((x, j) => [j ? ' ' : '', <span key={j} ref={ref && j === i ? word : undefined} data-word={j === i ? 'now' : j < i ? 'read' : undefined}>{x}</span>])
  return <><p className="ar words" lang="ar" dir="rtl">{row(v.ar.split(/\s+/), true)}</p>{latin && <p className="latin words">{row(pieces(v), false)}</p>}</>
}
