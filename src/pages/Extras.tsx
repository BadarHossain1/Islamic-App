import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useNow } from '../lib/clock'
import { ANY, doneId, type Extra } from '../lib/extra'
import { t } from '../lib/lang'
import { toggleDone } from '../lib/store'
import { stopText, timeText, useExtras } from '../ui/Extras'
import { Icon } from '../ui/Icon'
import { Proof } from '../ui/Proof'
import { Check, Head } from '../ui/bits'

function Card({ x, time, live, on, dayKey, first }: { x: Extra; time?: string; live?: boolean; on: boolean; dayKey: string; first: boolean }) {
  const [open, setOpen] = useState(first), name = t(x.name)
  return (
    <li id={x.id} className="extra" data-on={on || undefined}>
      <Check on={on} label={t('{name} done', { name })} onClick={() => toggleDone(doneId(x), dayKey)} />
      <div>
        <h3>{name}{live && <em className="tag">{t('Now')}</em>}</h3>
        <p className="rakats">{t(x.rakats)}</p>
        <p className="hint">{t(x.when)}{time && <><br />{time}</>}</p>
        <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}><summary>{t('How to pray it')}</summary>
          {open && <div className="extra-how">{x.how.length > 1 ? <ol>{x.how.map((h) => <li key={h}>{t(h)}</li>)}</ol> : <p>{t(x.how[0])}</p>}{x.link && <Link href={x.link[0]} className="text-link">{t(x.link[1])}<Icon name="right" size={18} /></Link>}{x.proofs.map((p) => <Proof key={p} id={p} />)}</div>}
        </details>
      </div>
    </li>
  )
}
export default function Extras() {
  const { key, log, list, stop } = useExtras(useNow()), hash = location.hash.slice(1), on = (x: Extra) => log.done.includes(doneId(x))
  useEffect(() => { if (hash) document.getElementById(hash)?.scrollIntoView() }, [hash])
  return (
    <div className="page">
      <Head title={t('Extra prayers')} back={t('Today')} to="/"><p>{t('The prayers beside the five fard ones. You do not have to pray them all. Start with one and keep it.')}</p></Head>
      {stop && <p className="notice">{stopText(stop, list)}</p>}
      <section aria-labelledby="day"><h2 id="day">{t('Today, in order')}</h2><ul className="extras">{list.map((s) => <Card key={s.x.id} x={s.x} time={timeText(s)} live={s.state === 'now'} on={on(s.x)} dayKey={key} first={hash === s.x.id} />)}</ul></section>
      <section aria-labelledby="any"><h2 id="any">{t('When you need them')}</h2><ul className="extras">{ANY.map((x) => <Card key={x.id} x={x} on={on(x)} dayKey={key} first={hash === x.id} />)}</ul></section>
      <section className="notice" aria-labelledby="not"><h2 id="not">{t('When not to pray them')}</h2><p>{t('While the sun rises, while it is at its highest, and while it sets. From the start of Fajr until the sun is up, only the 2 rakats Sunnah of Fajr. None between the fard of Asr and sunset, and none during the Friday khutbah.')}</p><Proof id="three-times" /><Proof id="no-prayer" /></section>
      <p className="hint">{t('The rakats here follow the Hanafi way, which most people in Bangladesh use. If your imam teaches you another number, follow your imam.')}</p>
    </div>
  )
}
