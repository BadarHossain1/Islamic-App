import { memo } from 'react'
import { Link } from 'wouter'
import { playDua } from '../lib/audio'
import type { Dua } from '../lib/data'
import { num, t } from '../lib/lang'
import { dayLog, editDay, getState, today, toggleFav, set, useStore } from '../lib/store'
import { Icon } from './Icon'
import { Arabic, Latin, PlayButton, Source, StillEnglish, say } from './bits'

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
  const fav = useStore((s) => s.favs.includes(dua.id)), love = () => { const old = getState().favs; toggleFav(dua.id); say(fav ? t('Taken out of My duas') : t('Added to My duas'), () => set({ favs: old })) }
  return (
    <article className="dua" id={dua.id} data-full={full || undefined}>
      <div className="dua-head"><h2>{dua.title}</h2><div className="dua-tools"><button type="button" className="round plain heart" aria-pressed={fav} aria-label={t('{name} in My duas', { name: dua.title })} onClick={love}><Icon name="heart" size={22} /></button><PlayButton id={dua.id} label={dua.title} start={() => playDua(dua)} /></div></div>
      {dua.note && <p className="hint">{dua.note}</p>}
      <Arabic>{dua.ar}</Arabic><Latin>{dua.la}</Latin><p lang={dua.english ? 'en' : undefined}>{dua.en}</p>{dua.english && <StillEnglish />}
      {dua.why && <p className="why">{dua.why}</p>}
      <div className="dua-foot">
        <button type="button" className="said" aria-label={t('{name}: said {n} of {all}', { name: dua.title, n: said, all: dua.times })} onClick={tap}><i>{full ? <Icon name="check" size={18} /> : num(dua.times - said)}</i>{full ? t('Done') : dua.times === 1 ? t('Say it once') : said ? t('{n} more', { n: dua.times - said }) : t('Say it {n} times', { n: dua.times })}</button>
        {lesson && <Link href={`/learn/dua/${dua.id}`} className="text-link">{t('Learn by heart')}</Link>}
      </div>
      <details><summary>{t('Where it is from')}</summary><Refs text={dua.ref} /></details>
    </article>
  )
})
