import { useEffect } from 'react'
import { Link, useParams } from 'wouter'
import { useData, type Dua } from '../lib/data'
import { k, t } from '../lib/lang'
import { dayLog, editDay, markDone, today, useStore } from '../lib/store'
import { DuaCard } from '../ui/DuaCard'
import { Icon } from '../ui/Icon'
import { Head, useMore } from '../ui/bits'

const AFTER: Record<string, [string, string]> = { morning: ['/', k('Back to Today')], evening: ['/tasbeeh', k('Now 100 tasbeeh')], sleep: ['/surahs/67', k('Now Surah Al-Mulk')], 'after-prayer': ['/tasbeeh', k('Now the tasbeeh: 33, 33 and 34')] }
export default function DuaGroup() {
  const { group } = useParams<{ group: string }>(), { groups, duas } = useData('duas'), lessons = useData('lessons')
  const mine = group === 'mine', favs = useStore((s) => s.favs)
  const g = mine ? { name: t('My duas'), hint: t('The ones you keep close') } : groups.find((x) => x.id === group), list = mine ? favs.map((id) => duas.find((d) => d.id === id)).filter((d): d is Dua => !!d) : duas.filter((d) => d.groups.includes(group)), more = useMore(list.length, 6)
  const reps = useStore((s) => dayLog(s, today()).reps), said = list.filter((d) => (reps[d.id] ?? 0) >= d.times).length, all = said === list.length && said > 0
  const hash = location.hash.slice(1)
  useEffect(() => { if (hash) more.all() }, [hash])
  useEffect(() => { if (hash) document.getElementById(hash)?.scrollIntoView() }, [hash, more.n])
  useEffect(() => { if (all && !mine) markDone(group) }, [all, group])
  if (!g) return <div className="empty"><h1>{t('Nothing here')}</h1><p>{t('We do not have these duas.')}</p><Link href="/duas" className="btn">{t('All duas')}</Link></div>
  if (!list.length) return <div className="page"><Head title={g.name} back={t('Duas')} to="/duas" /><p>{t('Nothing here yet. Open any dua and tap its heart, and it will wait for you here.')}</p><Link href="/duas" className="btn">{t('All duas')}</Link></div>
  const again = () => { editDay(today(), (d) => ({ reps: Object.fromEntries(Object.entries(d.reps).filter(([id]) => !list.some((x) => x.id === id))) })); scrollTo(0, 0) }
  return (
    <div className="page">
      <Head title={g.name} back={t('Duas')} to="/duas"><p>{g.hint}</p></Head>
      <div className="progress" role="progressbar" aria-label={t('Duas said')} aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={said}><i style={{ transform: `scaleX(${said / list.length})` }} /><span>{t('{n} of {all}', { n: said, all: list.length })}</span></div>
      {group === 'forgiveness' && <section className="notice tawbah" aria-labelledby="how"><h2 id="how">{t('How to make tawbah')}</h2><ol><li>{t('Stop the sin.')}</li><li>{t('Feel sorry for it in your heart.')}</li><li>{t('Decide that you will not go back to it.')}</li><li>{t('If you hurt a person or took something, put it right with them.')}</li></ol><p>{t('Then ask Allah to forgive you. Any dua below is good, and so are your own words. If you fall again, come back again.')}</p><Link href="/extra#tawbah" className="text-link">{t('Pray 2 rakats of tawbah')}<Icon name="right" size={18} /></Link></section>}
      {list.slice(0, more.n).map((d) => <DuaCard key={d.id} dua={d} lesson={lessons.some((l) => l.dua === d.id)} />)}
      {more.end}
      <footer className="group-end">
        <p>{all ? t('All done. May Allah accept it from you.') : t('You do not have to finish them all. A few every day is better than many once.')}</p>
        <div className="actions">{AFTER[group] && <Link href={AFTER[group][0]} className="btn">{t(AFTER[group][1])}</Link>}{said > 0 && <button type="button" className="btn btn-soft" onClick={again}><Icon name="undo" size={18} />{t('Start again')}</button>}</div>
      </footer>
    </div>
  )
}
