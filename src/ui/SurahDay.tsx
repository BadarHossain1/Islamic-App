import { Link } from 'wouter'
import { useData } from '../lib/data'
import { num, t } from '../lib/lang'
import { dayLog, useStore } from '../lib/store'
import { surahsFor } from '../lib/surahs'
import { Icon } from './Icon'

/** The surahs for this day. A surah gets its tick when you listen to the end, or say on its page that you have read it. */
export function SurahDay({ dayKey }: { dayKey: string }) {
  const rows = surahsFor(dayKey, useData('surahs')), done = useStore((s) => dayLog(s, dayKey).done), all = rows.flatMap((r) => r.list), n = all.filter((s) => done.includes(`surah-${s.n}`)).length
  return (
    <section className="surah-day" aria-labelledby="surahs-today">
      <div className="row-head"><h2 id="surahs-today">{t('Surahs for today')}</h2><p>{t('{n} of {all}', { n, all: all.length })}</p></div>
      {rows.map((r) => (
        <div key={r.id} className="surah-row"><h3>{t(r.name)}</h3>
          <ul>{r.list.map((s) => { const on = done.includes(`surah-${s.n}`); return <li key={s.n}><Link href={`/surahs/${s.n}`} data-on={on || undefined}><i aria-hidden="true">{on ? <Icon name="check" size={16} /> : num(s.n)}</i>{s.name}{on && <span className="sr">, {t('Read today')}</span>}</Link></li> })}</ul>
        </div>
      ))}
    </section>
  )
}
