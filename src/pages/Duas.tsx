import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useData, type Dua } from '../lib/data'
import { dayLog, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'

const TIMES = ['morning', 'evening', 'sleep', 'after-prayer'], plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0670\u06d6-\u06ed'’`-]/g, '')
export default function Duas() {
  const { groups, duas } = useData('duas'), [q, setQ] = useState(''), [daily, setDaily] = useState(false), done = useStore((s) => dayLog(s, today()).done)
  const word = plain(useDeferredValue(q).trim()), text = useMemo(() => new Map(duas.map((d) => [d.id, plain(`${d.title} ${d.en} ${d.la} ${d.ar} ${d.groups.map((g) => groups.find((x) => x.id === g)!).map((g) => `${g.name} ${g.hint}`).join(' ')}`)])), [duas, groups])
  const has = (d: Dua) => !daily || d.daily, count = (id: string) => duas.filter((d) => d.groups.includes(id) && has(d)).length
  const found = word ? duas.filter((d) => has(d) && word.split(/\s+/).every((w) => text.get(d.id)!.includes(w))) : []
  const main = TIMES.map((t) => groups.find((g) => g.id === t)!), rest = groups.filter((g) => !TIMES.includes(g.id) && count(g.id))
  return (
    <div className="page">
      <header className="head"><h1>Duas</h1><p>From the Quran and hadith, each with its source.</p></header>
      <div className="find">
        <label className="search"><Icon name="search" size={20} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="rain, exam, grave, debt" aria-label="Search all duas" enterKeyHint="search" /></label>
        <div className="seg" role="group" aria-label="Show"><button type="button" aria-pressed={!daily} onClick={() => setDaily(false)}>All</button><button type="button" aria-pressed={daily} onClick={() => setDaily(true)}>Daily</button></div>
      </div>
      {word ? (
        <section aria-live="polite"><p className="hint">{found.length ? `${found.length} found` : `Nothing found for "${q.trim()}". Try one simple word, like "travel" or "sick".`}</p>
          <ul className="rows">{found.slice(0, 40).map((d) => <li key={d.id}><Link href={`/duas/${d.groups[0]}#${d.id}`}><span><b>{d.title}</b><small>{d.en}</small></span><Icon name="right" size={20} /></Link></li>)}</ul></section>
      ) : (
        <>
          <ul className="times">{main.map((g) => <li key={g.id}><Link href={`/duas/${g.id}`} data-group={g.id}><b>{g.name}</b><small>{done.includes(g.id) ? 'Done today' : g.hint}</small><span>{done.includes(g.id) ? <Icon name="check" size={20} /> : count(g.id)}</span></Link></li>)}</ul>
          <h2>For every moment</h2>
          <ul className="rows">{rest.map((g) => <li key={g.id}><Link href={`/duas/${g.id}`}><span><b>{g.name}</b><small>{g.hint}</small></span><em>{count(g.id)}</em><Icon name="right" size={20} /></Link></li>)}</ul>
        </>
      )}
    </div>
  )
}
