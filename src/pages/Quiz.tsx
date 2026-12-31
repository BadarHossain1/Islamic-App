import { useEffect, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useData } from '../lib/data'
import { k, num, t } from '../lib/lang'
import { fits, makeQuiz, score, weekOf } from '../lib/quiz'
import { getState, markDone, reviewed, set, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Arabic, Head, Latin } from '../ui/bits'

const ASK = { name: k('What does this name of Allah mean?'), dua: k('When do we say this dua?'), story: k('What do we learn from this story?') } as const
export default function Quiz() {
  const names = useData('names'), lessons = useData('lessons'), stories = useData('stories'), { duas } = useData('duas'), saved = useStore((s) => s.quiz), key = today(), content = { names, lessons, stories, duas }
  const old = saved && saved.week === weekOf(key) && fits(saved, content) ? saved : null
  const q = useMemo(() => { const s = getState(); return old ?? makeQuiz({ key, since: s.since, names: s.names, lessons: s.lessons }, content) }, [old, key, names, lessons, stories, duas])
  // the answer just given stays on the screen until "Next"
  const [shown, setShown] = useState<number | null>(null), i = shown ?? q.picks.length, ask = q.asks[i], pick = shown === null ? null : q.picks[i]
  useEffect(() => { if (shown === null && ask) document.getElementById('ask')?.focus() }, [i])
  const answer = (id: string) => {
    if (shown !== null) return
    const picks = [...q.picks, id]; set({ quiz: { ...q, picks } }); setShown(i)
    if (ask.kind === 'dua' && id !== ask.id) reviewed(ask.id, false)
    if (picks.length === q.asks.length) markDone('quiz', key)
  }
  const words = (kind: keyof typeof ASK, id: string) => (kind === 'name' ? names.find((n) => String(n.n) === id)!.en : kind === 'dua' ? duas.find((d) => d.id === id)!.title : stories.find((s) => s.id === id)!.lesson)
  const thing = (a: (typeof q.asks)[number]) => {
    if (a.kind === 'name') { const n = names.find((x) => String(x.n) === a.id)!; return <div className="quiz-ar"><Arabic big>{n.ar}</Arabic><p className="name-la">{n.la}</p></div> }
    if (a.kind === 'dua') { const d = duas.find((x) => x.id === a.id)!; return <div><Arabic>{d.ar}</Arabic><Latin>{d.la}</Latin></div> }
    const s = stories.find((x) => x.id === a.id)!; return <div><h3>{s.title}</h3><p>{s.body}</p></div>
  }
  const link = (a: (typeof q.asks)[number]) => (a.kind === 'name' ? '/learn/names' : a.kind === 'dua' ? `/learn/dua/${a.id}` : `/learn/stories/${a.id}`), wrong = q.asks.filter((a, n) => q.picks[n] !== a.id)
  return (
    <div className="page">
      <Head title={t('Weekly quiz')} back={t('Learn')} to="/learn"><p>{ask ? t('Question {n} of {all}', { n: i + 1, all: q.asks.length }) : t('A new quiz comes on Friday.')}</p></Head>
      {ask ? (
        <section className="quiz"><h2 id="ask" tabIndex={-1}>{t(ASK[ask.kind])}</h2>{thing(ask)}
          <ul>{ask.options.map((id) => { const right = pick && id === ask.id, bad = pick === id && !right; return <li key={id}><button type="button" data-right={right || undefined} data-wrong={bad || undefined} aria-disabled={!!pick} onClick={() => answer(id)}><span>{words(ask.kind, id)}</span>{right ? <Icon name="check" size={20} /> : bad ? <Icon name="close" size={20} /> : null}</button></li> })}</ul>
          <div className="quiz-end"><p role="status">{pick && (pick === ask.id ? t('Yes, that is right.') : ask.kind === 'dua' ? t('Not this one. The right answer is marked, and this dua comes back tomorrow for practice.') : t('Not this one. The right answer is marked.'))}</p>{pick && <button type="button" className="btn" onClick={() => setShown(null)}>{i + 1 < q.asks.length ? t('Next question') : t('See how I did')}<Icon name="next" size={20} /></button>}</div>
        </section>
      ) : (
        <section className="quiz-done"><p className="quiz-score"><b>{num(score(q))}</b><span>{t('of {n}', { n: q.asks.length })}</span></p><p>{wrong.length ? t('Well done for trying. These are good to look at again:') : t('MashaAllah, all of them.')}</p>
          {wrong.length > 0 && <ul className="rows">{wrong.map((a) => <li key={a.kind + a.id}><Link href={link(a)}><span><b>{a.kind === 'name' ? names.find((n) => String(n.n) === a.id)!.la : a.kind === 'dua' ? words('dua', a.id) : stories.find((s) => s.id === a.id)!.title}</b><small>{a.kind === 'dua' ? t('Dua') : words(a.kind, a.id)}</small></span><Icon name="right" size={20} /></Link></li>)}</ul>}
          <div className="actions"><Link href="/learn" className="btn">{t('Back to Learn')}</Link><button type="button" className="btn btn-soft" onClick={() => set({ quiz: { ...q, picks: [] } })}><Icon name="undo" size={18} />{t('Try again')}</button></div>
        </section>
      )}
      <p className="hint">{t('The questions come only from things you have seen in the app. The other answers are real too, they just belong to something else.')}</p>
    </div>
  )
}
