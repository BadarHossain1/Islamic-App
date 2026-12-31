import { playVoice } from '../lib/audio'
import { useData } from '../lib/data'
import { Head, PlayButton, Source, quoted, useMore } from '../ui/bits'
export default function HadithList() {
  const list = useData('hadith'), more = useMore(list.length, 10)
  return (
    <div className="page">
      <Head title="Hadith" back="Learn" to="/learn"><p>{list.length} short hadith. One of them comes up each day.</p></Head>
      {list.slice(0, more.n).map((h) => <article key={h.id} className="hadith"><div className="row-head">{h.who ? <p className="who">{h.who.replace(/[:,]$/, '')}:</p> : <span />}<PlayButton id={`hadith:${h.id}`} label={h.ref} start={() => playVoice(`hadith:${h.id}`, h.ref, 'Computer voice')} /></div><blockquote>{quoted(h.text)}</blockquote><Source text={h.ref} url={h.url} /></article>)}
      {more.end}
    </div>
  )
}
