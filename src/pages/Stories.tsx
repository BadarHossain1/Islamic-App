import { Link, useParams } from 'wouter'
import { playVoice } from '../lib/audio'
import { useData } from '../lib/data'
import { Arabic, Head, PlayButton, Source, quoted } from '../ui/bits'

export default function Stories() {
  const { id } = useParams<{ id?: string }>(), list = useData('stories'), i = list.findIndex((s) => s.id === id), s = list[i]
  if (!id) return (
    <div className="page">
      <Head title="His life ﷺ" back="Learn" to="/learn"><p>From an orphan in Makkah to the last morning in Madinah.</p></Head>
      <ol className="path">{list.map((x, n) => <li key={x.id}>{x.kind !== list[n - 1]?.kind && <h2>{x.kind}</h2>}<Link href={`/learn/stories/${x.id}`}><b>{x.title}</b><small>{x.when}</small></Link></li>)}</ol>
    </div>
  )
  if (!s) return <div className="empty"><h1>Nothing here</h1><p>We do not have this story.</p><Link href="/learn/stories" className="btn">All stories</Link></div>
  const next = list[(i + 1) % list.length]
  return (
    <article className="page story">
      <Head title={s.title} back="All stories" to="/learn/stories"><p>{s.when}</p></Head>
      <div className="actions"><PlayButton id={`story:${s.id}`} label={s.title} text="Listen" start={() => playVoice(`story:${s.id}`, s.title, 'Computer voice')} /></div>
      <p className="big">{s.body}</p>
      <figure>{s.quote.ar && <Arabic>{s.quote.ar}</Arabic>}<blockquote>{quoted(s.quote.text)}</blockquote><Source text={s.quote.ref} url={s.quote.url} /></figure>
      <p className="lesson"><b>What we learn:</b> {s.lesson}</p>
      <p className="hint">The story is a short summary in our own words. The quote is word for word from its source.</p>
      <Link href={`/learn/stories/${next.id}`} className="btn">Next: {next.title}</Link>
    </article>
  )
}
