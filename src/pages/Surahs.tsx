import { Link } from 'wouter'
import { useData } from '../lib/data'
import { isFriday } from '../lib/plan'
import { dayLog, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'

const NAMES = { night: 'At night', friday: 'On Friday', daily: 'Every day', any: 'At any time' } as const
export default function Surahs() {
  const list = useData('surahs'), done = useStore((s) => dayLog(s, today()).done), friday = isFriday(today())
  const order = friday ? (['friday', 'night', 'daily', 'any'] as const) : (['night', 'daily', 'friday', 'any'] as const)
  return (
    <div className="page">
      <header className="head"><h1>Surahs</h1><p>What to recite or listen to, and when. Read by Mishary Alafasy.</p></header>
      {order.map((w) => (
        <section key={w} className="surah-set" data-when={w}><h2>{NAMES[w]}</h2>
          <ul className="surahs">{list.filter((s) => s.when === w).map((s) => <li key={s.n}><Link href={`/surahs/${s.n}`}><span className="tile" data-on={done.includes(`surah-${s.n}`) || undefined}>{done.includes(`surah-${s.n}`) ? <Icon name="check" size={20} /> : s.n}</span><span><b>{s.name}</b><small>{s.title}</small></span><em>{s.verses} verses</em></Link></li>)}</ul>
        </section>
      ))}
      <Link href="/prayer#alerts" className="text-link"><Icon name="bell" size={18} />Set a surah reminder</Link>
    </div>
  )
}
