import { useEffect, useRef } from 'react'
import { Link, useParams } from 'wouter'
import { playSurah, usePlayer } from '../lib/audio'
import { useData, useVerses } from '../lib/data'
import { num, t } from '../lib/lang'
import { dayLog, markDone, today, toggleDone, useStore } from '../lib/store'
import { BISMILLAH } from '../lib/words'
import { Refs } from '../ui/DuaCard'
import { Icon } from '../ui/Icon'
import { LiveVerse } from '../ui/Words'
import { Arabic, Head, Latin, PlayButton } from '../ui/bits'

export default function Surah() {
  const n = Number(useParams<{ n: string }>().n), s = useData('surahs').find((x) => x.n === n), verses = useVerses(n), id = `surah-${n}`
  const live = usePlayer((p) => (p.track?.id === id ? p.list[p.i]?.verse ?? -1 : -1)), done = useStore((st) => dayLog(st, today()).done.includes(id)), box = useRef<HTMLOListElement>(null)
  // follow the reciter, unless a verse is already well on screen
  useEffect(() => { if (live < 1) return; const li = box.current?.children[live - 1]; if (!li) return; const r = li.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 170) li.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [live])
  if (!s) return <div className="empty"><h1>{t('Nothing here')}</h1><p>{t('We do not have this surah yet.')}</p><Link href="/surahs" className="btn">{t('All surahs')}</Link></div>
  const play = (from = 1) => playSurah(n, s.name, s.verses, from, () => markDone(id))
  return (
    <div className="page">
      <Head title={s.name} back={t('Surahs')} to="/surahs"><p>{s.title}. {t('{n} verses', { n: s.verses })}.</p></Head>
      <p>{s.why}</p>{s.ref && <details><summary>{t('Where it is from')}</summary><Refs text={s.ref} /></details>}
      <div className="actions"><PlayButton id={id} label={t('Surah {name}', { name: s.name })} text={t('Listen')} start={() => play()} /></div>
      {n !== 1 && <div className="bismillah" data-live={live === 0 || undefined}>{live === 0 ? <LiveVerse v={BISMILLAH} /> : <><Arabic>{BISMILLAH.ar}</Arabic><Latin>{BISMILLAH.la}</Latin></>}</div>}
      <ol className="verses" ref={box}>
        {verses.map((v, i) => <li key={i} data-live={live === i + 1 || undefined} aria-current={live === i + 1 || undefined}>{live === i + 1 && v.t ? <LiveVerse v={{ ...v, t: v.t }} /> : <><Arabic>{v.ar}</Arabic><Latin>{v.la}</Latin></>}<p>{v.en}</p><button type="button" className="verse-no" aria-label={t('Listen from verse {n}', { n: i + 1 })} onClick={() => play(i + 1)}><Icon name="play" size={14} />{num(i + 1)}</button></li>)}
      </ol>
      <footer className="group-end"><button type="button" className={done ? 'btn btn-soft' : 'btn'} aria-pressed={done} onClick={() => toggleDone(id)}><Icon name="check" size={20} />{done ? t('Read today') : t('I have read it')}</button></footer>
    </div>
  )
}
