import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useData, type Dua } from '../lib/data'
import { num, t } from '../lib/lang'
import { dayLog, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'

const TIMES = ['morning', 'evening', 'sleep', 'after-prayer'], plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0670\u06d6-\u06ed\u200c'‘’`-]/g, '')
export default function Duas() {
  const { groups, duas } = useData('duas'), [q, setQ] = useState(''), [daily, setDaily] = useState(false), done = useStore((s) => dayLog(s, today()).done), favs = useStore((s) => s.favs), mine = favs.filter((id) => duas.some((d) => d.id === id)).length
  const word = plain(useDeferredValue(q).trim()), text = useMemo(() => new Map(duas.map((d) => [d.id, plain(`${d.title} ${d.en} ${d.la} ${d.ar} ${d.groups.map((g) => groups.find((x) => x.id === g)!).map((g) => `${g.name} ${g.hint}`).join(' ')}`)])), [duas, groups])
  const has = (d: Dua) => !daily || d.daily, count = (id: string) => duas.filter((d) => d.groups.includes(id) && has(d)).length
  const found = word ? duas.filter((d) => has(d) && word.split(/\s+/).every((w) => text.get(d.id)!.includes(w))) : []
  const main = TIMES.map((x) => groups.find((g) => g.id === x)!), rest = groups.filter((g) => !TIMES.includes(g.id) && count(g.id))
  return (
    <div className="page">
      <header className="head"><h1>{t('Duas')}</h1><p>{t('From the Quran and hadith, each with its source.')}</p></header>
      <div className="find">
        <label className="search"><Icon name="search" size={20} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('rain, exam, grave, debt')} aria-label={t('Search all duas')} enterKeyHint="search" /></label>
        <div className="seg" role="group" aria-label={t('Show')}><button type="button" aria-pressed={!daily} onClick={() => setDaily(false)}>{t('All')}</button><button type="button" aria-pressed={daily} onClick={() => setDaily(true)}>{t('Daily')}</button></div>
      </div>
      {word ? (
        <section aria-live="polite"><p className="hint">{found.length ? t('{n} found', { n: found.length }) : t('Nothing found for "{word}". Try one simple word, like "travel" or "sick".', { word: q.trim() })}</p>
          <ul className="rows">{found.slice(0, 40).map((d) => <li key={d.id}><Link href={`/duas/${d.groups[0]}#${d.id}`}><span><b>{d.title}</b><small lang={d.english ? 'en' : undefined}>{d.en}</small></span><Icon name="right" size={20} /></Link></li>)}</ul></section>
      ) : (
        <>
          <Link href="/duas/mine" className="mine"><Icon name="heart" size={22} /><span><b>{t('My duas')}</b><small>{mine ? t('The ones you keep close') : t('Tap the heart on a dua to keep it here')}</small></span>{mine > 0 && <em>{num(mine)}</em>}<Icon name="right" size={20} /></Link>
          <ul className="times">{main.map((g) => <li key={g.id}><Link href={`/duas/${g.id}`} data-group={g.id}><b>{g.name}</b><small>{done.includes(g.id) ? t('Done today') : g.hint}</small><span>{done.includes(g.id) ? <Icon name="check" size={20} /> : num(count(g.id))}</span></Link></li>)}</ul>
          <h2>{t('For every moment')}</h2>
          <ul className="rows">{rest.map((g) => <li key={g.id}><Link href={`/duas/${g.id}`}><span><b>{g.name}</b><small>{g.hint}</small></span><em>{num(count(g.id))}</em><Icon name="right" size={20} /></Link></li>)}</ul>
        </>
      )}
    </div>
  )
}
