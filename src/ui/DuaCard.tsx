import { memo } from 'react'
import { Link } from 'wouter'
import { playDua } from '../lib/audio'
import type { Dua } from '../lib/data'
import { dayLog, editDay, today, useStore } from '../lib/store'
import { Icon } from './Icon'
import { Arabic, Latin, PlayButton, Source } from './bits'

/** "Sahih al-Bukhari 6306" opens on sunnah.com, a Quran verse opens on quran.com. Other books have no link. */
const BOOKS: [RegExp, string][] = [[/^Sahih al-Bukhari (\d+)/, 'bukhari:'], [/^Sahih Muslim (\d+)/, 'muslim:'], [/^Sunan Abi Dawud (\d+)/, 'abudawud:'], [/^Jami` at-Tirmidhi (\d+)/, 'tirmidhi:'], [/^Sunan an-Nasa'i (\d+)/, 'nasai:'], [/^Sunan Ibn Majah (\d+)/, 'ibnmajah:']]
export function refUrl(ref: string) {
  const q = /^Quran (\d+):(\d+(?:-\d+)?)/.exec(ref); if (q) return `https://quran.com/${q[1]}/${q[2]}`
  for (const [re, slug] of BOOKS) { const m = re.exec(ref); if (m) return `https://sunnah.com/${slug}${m[1]}` }
}
export const Refs = ({ text }: { text: string }) => <>{text.split('; ').map((r) => <Source key={r} text={r} url={refUrl(r)} />)}</>

export const DuaCard = memo(function DuaCard({ dua, lesson }: { dua: Dua; lesson: boolean }) {
  const said = useStore((s) => dayLog(s, today()).reps[dua.id] ?? 0), full = said >= dua.times
  const tap = () => { editDay(today(), (d) => ({ reps: { ...d.reps, [dua.id]: full ? 0 : said + 1 } })); navigator.vibrate?.(said + 1 >= dua.times ? 40 : 10) }
  return (
    <article className="dua" id={dua.id} data-full={full || undefined}>
      <div className="dua-head"><h2>{dua.title}</h2><PlayButton id={dua.id} label={dua.title} start={() => playDua(dua)} /></div>
      {dua.note && <p className="hint">{dua.note}</p>}
      <Arabic>{dua.ar}</Arabic><Latin>{dua.la}</Latin><p>{dua.en}</p>
      {dua.why && <p className="why">{dua.why}</p>}
      <div className="dua-foot">
        <button type="button" className="said" aria-label={`${dua.title}: said ${said} of ${dua.times}`} onClick={tap}><i>{full ? <Icon name="check" size={18} /> : dua.times - said}</i>{full ? 'Done' : dua.times === 1 ? 'Say it once' : said ? `${dua.times - said} more` : `Say it ${dua.times} times`}</button>
        {lesson && <Link href={`/learn/dua/${dua.id}`} className="text-link">Learn by heart</Link>}
      </div>
      <details><summary>Where it is from</summary><Refs text={dua.ref} /></details>
    </article>
  )
})
