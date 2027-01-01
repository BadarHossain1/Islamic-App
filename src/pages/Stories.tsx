import { Link, useParams } from 'wouter'
import { playVoice } from '../lib/audio'
import { useData } from '../lib/data'
import { k, t } from '../lib/lang'
import { Arabic, Head, PlayButton, Source, StillEnglish, quoted } from '../ui/bits'

const SETS = {
  stories: { title: k('His life ﷺ'), hint: k('From an orphan in Makkah to the last morning in Madinah.'), all: k('All stories'), key: 'story' },
  prophets: { title: k('The prophets before him'), hint: k('From Adam to Isa, peace be upon them. Each story comes from the Quran.'), all: k('All prophets'), key: 'prophet' },
}
export default function Stories({ set = 'stories' }: { set?: keyof typeof SETS }) {
  const S = SETS[set], base = `/learn/${set}`, { id } = useParams<{ id?: string }>(), list = useData(set), i = list.findIndex((s) => s.id === id), s = list[i]
  if (!id) return (
    <div className="page">
      <Head title={t(S.title)} back={t('Learn')} to="/learn"><p>{t(S.hint)}</p></Head>
      <ol className="path">{list.map((x, n) => <li key={x.id}>{x.kind !== list[n - 1]?.kind && <h2>{x.kind}</h2>}<Link href={`${base}/${x.id}`}><b>{x.title}</b><small>{x.when}</small></Link></li>)}</ol>
    </div>
  )
  if (!s) return <div className="empty"><h1>{t('Nothing here')}</h1><p>{t('We do not have this story.')}</p><Link href={base} className="btn">{t(S.all)}</Link></div>
  const next = list[(i + 1) % list.length]
  return (
    <article className="page story">
      <Head title={s.title} back={t(S.all)} to={base}><p>{set === 'prophets' ? `${s.kind}. ${s.when}` : s.when}</p></Head>
      <div className="actions"><PlayButton id={`${S.key}:${s.id}`} label={s.title} text={t('Listen')} start={() => playVoice(`${S.key}:${s.id}`, s.title, t('Computer voice'))} /></div>
      <p className="big">{s.body}</p>
      <figure>{s.quote.ar && <Arabic>{s.quote.ar}</Arabic>}<blockquote lang={s.quote.english ? 'en' : undefined}>{quoted(s.quote.text)}</blockquote>{s.quote.english && <StillEnglish />}<Source text={s.quote.ref} url={s.quote.url} /></figure>
      <p className="lesson"><b>{t('What we learn:')}</b> {s.lesson}</p>
      <p className="hint">{t('The story is a short summary in our own words. The quote is word for word from its source.')}</p>
      <Link href={`${base}/${next.id}`} className="btn">{t('Next: {name}', { name: next.title })}</Link>
    </article>
  )
}
