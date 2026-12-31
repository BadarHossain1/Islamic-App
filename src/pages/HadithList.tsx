import { playVoice } from '../lib/audio'
import { useData } from '../lib/data'
import { source, t } from '../lib/lang'
import { Head, PlayButton, Source, quoted, useMore } from '../ui/bits'
export default function HadithList() {
  const list = useData('hadith'), more = useMore(list.length, 10)
  return (
    <div className="page">
      <Head title={t('Hadith')} back={t('Learn')} to="/learn"><p>{t('{n} short hadith. One of them comes up each day.', { n: list.length })}</p></Head>
      {list.slice(0, more.n).map((h) => <article key={h.id} className="hadith"><div className="row-head">{h.who ? <p className="who">{h.who.replace(/[:,]$/, '')}:</p> : <span />}<PlayButton id={`hadith:${h.id}`} label={source(h.ref)} start={() => playVoice(`hadith:${h.id}`, source(h.ref), t('Computer voice'))} /></div><blockquote>{quoted(h.text)}</blockquote><Source text={h.ref} url={h.url} /></article>)}
      {more.end}
    </div>
  )
}
