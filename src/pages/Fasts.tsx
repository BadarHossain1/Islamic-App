import { useMemo } from 'react'
import { fastsFor, hijri, type FastId, type Moon } from '../../shared/hijri'
import { addDays, dhaka } from '../../shared/time'
import { useNow } from '../lib/clock'
import { islamicDate, k, longDate, t } from '../lib/lang'
import { saveSoon } from '../lib/push'
import { correctDate, islamicDay, set, usePlace, useStore } from '../lib/store'
import { AlertsOff, FastAlert } from '../ui/AlertChoices'
import { MoonAsk } from '../ui/Moon'
import { Proof } from '../ui/Proof'
import { Head, say } from '../ui/bits'

const NAME: Record<FastId, string> = { arafah: k('Day of Arafah'), ashura: k('Ashura, 10 Muharram'), ashura9: k('9 Muharram, before Ashura'), white: k('White day'), monday: k('Monday'), thursday: k('Thursday') }
const KINDS: { proof: string; ids: FastId[]; name: string; when: string }[] = [
  { proof: 'monday', ids: ['monday', 'thursday'], name: k('Mondays and Thursdays'), when: k('Every week') },
  { proof: 'white', ids: ['white'], name: k('The white days'), when: k('The 13th, 14th and 15th of each Islamic month') },
  { proof: 'arafah', ids: ['arafah'], name: k('Day of Arafah'), when: k('9 Dhul-Hijjah, for people who are not on Hajj') },
  { proof: 'ashura', ids: ['ashura'], name: k('Ashura'), when: k('10 Muharram') },
  { proof: 'ashura9', ids: ['ashura9'], name: k('The day before Ashura'), when: k('9 Muharram, together with Ashura') },
]
const LIST = 8
/** The next days, and for each kind of fast the first day it comes. */
function plan(from: string, moon: Moon) {
  const list: { key: string; fasts: FastId[] }[] = [], first: Partial<Record<FastId, string>> = {}; let shawwal = ''
  for (let i = 0, key = from; i < 385; i++, key = addDays(key, 1)) {
    const f = fastsFor(key, moon); if (f.shawwal && !shawwal) shawwal = key
    if (f.fasts.length && list.length < LIST) list.push({ key, fasts: f.fasts })
    for (const id of f.fasts) first[id] ??= key
  }
  return { list, first, shawwal }
}
export default function Fasts() {
  const now = useNow(), place = usePlace(), moon = useStore((s) => s.moon), today = dhaka(now).key, night = islamicDay(now, place), { list, first, shawwal } = useMemo(() => plan(today, moon), [today, moon]), no = fastsFor(today, moon).no
  const day = (key: string) => (key === today ? t('Today') : key === addDays(today, 1) ? t('Tomorrow') : longDate(key))
  const move = (by: 1 | -1) => { correctDate(night, by); saveSoon(() => {}); say(t('The Islamic date is changed on this phone.'), () => { set({ moon }); saveSoon(() => {}) }) }
  return (
    <div className="page">
      <Head title={t('Islamic date and fasts')} back={t('Today')} to="/" />
      <section className="date-big"><p className="date-text">{islamicDate(night, moon)}</p><p>{night === today ? longDate(today) : t('The new Islamic day began at Maghrib. In the calendar it is still {date}.', { date: longDate(today) })}</p>
        <details><summary>{t('Is the date different at your mosque?')}</summary><p className="hint">{t('The app starts each month one day after the Saudi calendar, as is usual in Bangladesh. The real start depends on the moon.')}</p><div className="actions"><button type="button" className="btn btn-soft" onClick={() => move(-1)}>{t('One day back')}</button><button type="button" className="btn btn-soft" onClick={() => move(1)}>{t('One day forward')}</button></div></details>
      </section>
      <MoonAsk now={now} />
      {no && <section className="notice"><h2>{no === 'eid' ? t('Today is Eid') : t('Days of eating and drinking')}</h2><p>{t('Fasting is not allowed today.')}</p><Proof id={no} /></section>}
      <section><h2>{t('Next sunnah fasts')}</h2>
        <ul className="rows still">{list.map((x) => { const name = day(x.key), why = x.fasts.filter((f) => name !== longDate(x.key) || (f !== 'monday' && f !== 'thursday')); return <li key={x.key}><span><b>{name}</b>{why.length > 0 && <small>{why.map((f) => t(NAME[f])).join(' · ')}</small>}</span><em>{islamicDate(x.key, moon, true)}</em></li> })}</ul>
        <p className="hint">{t('In Ramadan, on both Eids and on the three days after Eid al-Adha there are no sunnah fasts, so those days are left out.')}</p>
        <FastAlert /><AlertsOff />
      </section>
      <section><h2>{t('Why these days')}</h2>
        {KINDS.map((x) => { const next = x.ids.map((id) => first[id]).filter(Boolean).sort()[0]; return <article key={x.proof} className="kind"><h3>{t(x.name)}</h3><p className="hint">{t(x.when)}{next && `. ${t('Next: {name}', { name: day(next) })}`}</p><Proof id={x.proof} /></article> })}
        <article className="kind"><h3>{t('Six days of Shawwal')}</h3><p className="hint">{t('Any six days after Eid al-Fitr, together or apart')}{shawwal && `. ${hijri(today, moon).m === 10 ? t('You can fast them now.') : t('From {date}', { date: longDate(shawwal) })}`}</p><Proof id="shawwal" /></article>
      </section>
    </div>
  )
}
