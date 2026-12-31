import { useEffect } from 'react'
import { Link, useParams } from 'wouter'
import { useData } from '../lib/data'
import { dayLog, editDay, markDone, today, useStore } from '../lib/store'
import { DuaCard } from '../ui/DuaCard'
import { Icon } from '../ui/Icon'
import { Head, useMore } from '../ui/bits'

const AFTER: Record<string, [string, string]> = { morning: ['/', 'Back to Today'], evening: ['/tasbeeh', 'Now 100 tasbeeh'], sleep: ['/surahs/67', 'Now Surah Al-Mulk'], 'after-prayer': ['/tasbeeh', 'Now the tasbeeh: 33, 33 and 34'] }
export default function DuaGroup() {
  const { group } = useParams<{ group: string }>(), { groups, duas } = useData('duas'), lessons = useData('lessons')
  const g = groups.find((x) => x.id === group), list = duas.filter((d) => d.groups.includes(group)), more = useMore(list.length, 6)
  const reps = useStore((s) => dayLog(s, today()).reps), said = list.filter((d) => (reps[d.id] ?? 0) >= d.times).length, all = said === list.length && said > 0
  const hash = location.hash.slice(1)
  useEffect(() => { if (hash) more.all() }, [hash])
  useEffect(() => { if (hash) document.getElementById(hash)?.scrollIntoView() }, [hash, more.n])
  useEffect(() => { if (all) markDone(group) }, [all, group])
  if (!g) return <div className="empty"><h1>Nothing here</h1><p>We do not have these duas.</p><Link href="/duas" className="btn">All duas</Link></div>
  const again = () => { editDay(today(), (d) => ({ reps: Object.fromEntries(Object.entries(d.reps).filter(([k]) => !list.some((x) => x.id === k))) })); scrollTo(0, 0) }
  return (
    <div className="page">
      <Head title={g.name} back="Duas" to="/duas"><p>{g.hint}</p></Head>
      <div className="progress" role="progressbar" aria-label="Duas said" aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={said}><i style={{ transform: `scaleX(${said / list.length})` }} /><span>{said} of {list.length}</span></div>
      {list.slice(0, more.n).map((d) => <DuaCard key={d.id} dua={d} lesson={lessons.some((l) => l.dua === d.id)} />)}
      {more.end}
      <footer className="group-end">
        <p>{all ? 'All done. May Allah accept it from you.' : 'You do not have to finish them all. A few every day is better than many once.'}</p>
        <div className="actions">{AFTER[group] && <Link href={AFTER[group][0]} className="btn">{AFTER[group][1]}</Link>}{said > 0 && <button type="button" className="btn btn-soft" onClick={again}><Icon name="undo" size={18} />Start again</button>}</div>
      </footer>
    </div>
  )
}
