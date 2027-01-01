import { Link } from 'wouter'
import { useData } from '../lib/data'
import { k, num, t } from '../lib/lang'
import { isFriday } from '../lib/plan'
import { dayLog, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { SurahDay } from '../ui/SurahDay'

const NAMES = { night: k('At night'), friday: k('On Friday'), daily: k('Every day'), any: k('At any time') } as const
export default function Surahs() {
  const list = useData('surahs'), done = useStore((s) => dayLog(s, today()).done), friday = isFriday(today())
  const order = friday ? (['friday', 'night', 'daily', 'any'] as const) : (['night', 'daily', 'friday', 'any'] as const)
  return (
    <div className="page">
      <header className="head"><h1>{t('Surahs')}</h1><p>{t('What to recite or listen to, and when. Read by Mishary Alafasy.')}</p></header>
      <SurahDay dayKey={today()} />
      {order.map((w) => (
        <section key={w} className="surah-set" data-when={w}><h2>{t(NAMES[w])}</h2>
          <ul className="surahs">{list.filter((s) => s.when === w).map((s) => <li key={s.n}><Link href={`/surahs/${s.n}`}><span className="tile" data-on={done.includes(`surah-${s.n}`) || undefined}>{done.includes(`surah-${s.n}`) ? <Icon name="check" size={20} /> : num(s.n)}</span><span><b>{s.name}</b><small>{s.title}</small></span><em>{t('{n} verses', { n: s.verses })}</em></Link></li>)}</ul>
        </section>
      ))}
      <Link href="/prayer#alerts" className="text-link"><Icon name="bell" size={18} />{t('Set a surah reminder')}</Link>
    </div>
  )
}
