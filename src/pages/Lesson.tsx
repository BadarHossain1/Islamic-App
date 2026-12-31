import { useState } from 'react'
import { Link, useParams } from 'wouter'
import { playDua, setRepeat } from '../lib/audio'
import { useData } from '../lib/data'
import { k, longDate, t } from '../lib/lang'
import { markDone, reviewed, today, useStore } from '../lib/store'
import { Refs } from '../ui/DuaCard'
import { Icon } from '../ui/Icon'
import { Arabic, Head, PlayButton } from '../ui/bits'

const STEPS = [[k('Listen'), k('Play it and follow with your finger. Repeat each piece out loud.')], [k('Half hidden'), k('Every second piece is hidden. Say it, then tap to check.')], [k('From memory'), k('Only the meaning is left. Say the whole dua, and tap to check.')]] as const
export default function Lesson() {
  const { id } = useParams<{ id: string }>(), l = useData('lessons').find((x) => x.dua === id), dua = useData('duas').duas.find((d) => d.id === id), log = useStore((s) => s.lessons[id])
  const [step, setStep] = useState(0), [shown, setShown] = useState<number[]>([]), [end, setEnd] = useState<boolean | null>(null)
  if (!l || !dua) return <div className="empty"><h1>{t('Nothing here')}</h1><p>{t('We do not have this lesson.')}</p><Link href="/learn" className="btn">{t('Back to Learn')}</Link></div>
  const go = (n: number) => { setStep(n); setShown([]); setEnd(null) }, hidden = (i: number) => !shown.includes(i) && (step === 2 || (step === 1 && i % 2 === (l.chunks.length > 1 ? 1 : 0)))
  const finish = (knew: boolean) => { reviewed(id, knew); markDone('learn', today()); setEnd(knew) }
  return (
    <div className="page">
      <Head title={dua.title} back={t('Learn')} to="/learn" />
      <p className="hint-box"><Icon name="lamp" size={22} /><span>{l.hint}</span></p>
      <div className="seg wide" role="group" aria-label={t('Steps')}>{STEPS.map(([name], i) => <button key={name} type="button" aria-pressed={step === i} onClick={() => go(i)}>{t(name)}</button>)}</div>
      <p className="hint">{t(STEPS[step][1])}</p>
      <div className="actions"><PlayButton id={dua.id} label={dua.title} text={t('Listen again and again')} start={() => { setRepeat(true); playDua(dua) }} /></div>
      <ol className="chunks">
        {l.chunks.map((c, i) => <li key={i}><button type="button" data-hidden={hidden(i) || undefined} aria-label={hidden(i) ? t('Hidden piece: {text}. Tap to show', { text: c.en }) : undefined} disabled={step === 0} onClick={() => setShown((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}><span className="cover"><span className="latin">{c.la}</span><Arabic as="span">{c.ar}</Arabic></span><span className="mean">{c.en}</span></button></li>)}
      </ol>
      <footer className="group-end">
        {step < 2 ? <button type="button" className="btn" onClick={() => { go(step + 1); scrollTo(0, 0) }}>{step ? t('Now from memory') : t('I can follow it')}<Icon name="next" size={20} /></button>
          : end === null ? <><p>{t('Did you know it?')}</p><div className="actions"><button type="button" className="btn" onClick={() => finish(true)}>{t('Yes, I knew it')}</button><button type="button" className="btn btn-soft" onClick={() => finish(false)}>{t('Not yet')}</button></div></>
          : <><p role="status">{end ? t('MashaAllah.') : t('That is fine. Slow and steady.')} {t('It comes back on {date}.', { date: longDate(log?.due ?? today()) })}</p><Link href="/learn" className="btn">{t('Back to Learn')}</Link></>}
      </footer>
      <details><summary>{t('Where it is from')}</summary><Refs text={dua.ref} /></details>
    </div>
  )
}
