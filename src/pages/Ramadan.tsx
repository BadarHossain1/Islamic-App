import { useState } from 'react'
import { Link } from 'wouter'
import { dayTimes } from '../../shared/prayer'
import { addDays, dhaka } from '../../shared/time'
import { useNow } from '../lib/clock'
import { useData } from '../lib/data'
import { clock, longDate, num, t } from '../lib/lang'
import { daysUntil, fastingNow, ramadanMonth } from '../lib/ramadan'
import { islamicDay, markFast, usePlace, useStore } from '../lib/store'
import { AlertsOff, RamadanAlerts } from '../ui/AlertChoices'
import { DuaCard } from '../ui/DuaCard'
import { Countdown } from '../ui/Fasting'
import { Icon } from '../ui/Icon'
import { MoonAsk } from '../ui/Moon'
import { Proof } from '../ui/Proof'
import { Head, Sheet, Switch } from '../ui/bits'

function Days({ start, days, today }: { start: string; days: number; today: string }) {
  const fasts = useStore((s) => s.fasts), place = usePlace(), [open, setOpen] = useState<number | null>(null), keys = Array.from({ length: days }, (_, i) => addDays(start, i)), n = keys.filter((x) => fasts[x] === 'yes').length
  const key = open === null ? null : keys[open], mark = key ? fasts[key] : undefined, time = key ? dayTimes(key, place) : null
  const word = (x: string) => (fasts[x] === 'yes' ? t('fasted') : fasts[x] ? t('not fasted') : t('not marked'))
  return (
    <section aria-labelledby="days"><div className="row-head"><h2 id="days">{t('My days')}</h2><p>{t('{n} fasted', { n })}</p></div>
      <ol className="days30">{keys.map((x, i) => <li key={x}><button type="button" data-mark={fasts[x]} data-today={x === today || undefined} aria-label={`${t('Day {n}', { n: i + 1 })}, ${longDate(x)}, ${word(x)}`} onClick={() => setOpen(i)}>{fasts[x] === 'yes' ? <Icon name="check" size={20} /> : num(i + 1)}</button></li>)}</ol>
      <p className="hint">{t('Tap a day to mark it, or to see its times.')}</p>
      <Sheet open={key !== null} onClose={() => setOpen(null)} title={t('Day {n}', { n: (open ?? 0) + 1 })}>
        {key && time && <><p>{longDate(key)}. {t('Sehri ends at {time}', { time: clock(time.sehriEnd) })}, {t('iftar at {time}.', { time: clock(time.maghrib) })}</p>
          {key > today ? <p className="hint">{t('You can mark this day when it comes.')}</p> : <>
            <div className="actions"><button type="button" className={mark === 'yes' ? 'btn' : 'btn btn-soft'} aria-pressed={mark === 'yes'} onClick={() => { markFast(key, mark === 'yes' ? null : 'yes'); setOpen(null) }}><Icon name="check" size={20} />{t('Fasted')}</button><button type="button" className={mark && mark !== 'yes' ? 'btn' : 'btn btn-soft'} aria-pressed={!!mark && mark !== 'yes'} onClick={() => markFast(key, mark && mark !== 'yes' ? null : 'no')}>{t('Not fasting')}</button></div>
            {mark && mark !== 'yes' && <Switch label={t('Add it to the fasts I will make up')} hint={t('It is counted under Missed prayers and fasts')} on={mark === 'owed'} onChange={(on) => markFast(key, on ? 'owed' : 'no')} />}
          </>}</>}
      </Sheet>
    </section>
  )
}
const TEN = [21, 23, 25, 27, 29]
export default function Ramadan() {
  const now = useNow(), place = usePlace(), moon = useStore((s) => s.moon), f = fastingNow(now, place, moon), today = dhaka(now).key, night = islamicDay(now, place), r = ramadanMonth(night, moon), { duas } = useData('duas'), left = daysUntil(today, r.start)
  const dua = (id: string) => duas.find((d) => d.id === id)!, lastTen = !!f && f.d >= 21
  const ten = (
    <section className="ten" aria-labelledby="ten"><h2 id="ten">{t('The last ten nights')}</h2><Proof id="ten" /><Proof id="qadr" />
      <p className="hint">{t('The night comes before the day. These are the evenings of the odd nights:')}</p>
      <ul className="nights">{TEN.map((n) => { const eve = addDays(r.start, n - 2); return <li key={n} data-now={(f?.d === n && f.next === 'sehri') || undefined}><b>{num(n)}</b><span>{longDate(eve)}</span></li> })}</ul>
      <DuaCard dua={dua('fast-qadr')} lesson={false} />
    </section>
  )
  return (
    <div className="page">
      <Head title={t('Ramadan')} back={t('Today')} to="/">{r.when === 'before' && <p>{left === 1 ? t('Probably starts tomorrow, {date}. The moon decides.', { date: longDate(r.start) }) : t('{n} days to go. It probably starts on {date}. The moon decides.', { n: left, date: longDate(r.start) })}</p>}{r.when === 'after' && <p>{t('May Allah accept it from you.')}</p>}</Head>
      <MoonAsk now={now} />
      {f && <Countdown f={f} now={now} place={place} />}
      {lastTen && ten}
      {r.when !== 'before' && <Days start={r.start} days={r.days} today={today} />}
      <section><h2>{t('For iftar and sehri')}</h2><DuaCard dua={dua('fast-open')} lesson={false} /><DuaCard dua={dua('fast-host')} lesson={false} /><Proof id="iftar" /><Proof id="sehri" /></section>
      <section><h2>{t('Taraweeh')}</h2><p>{t('It is on your daily list on every night of Ramadan.')}</p><Proof id="taraweeh" /></section>
      {!lastTen && ten}
      <section className="alerts"><RamadanAlerts /><AlertsOff /></section>
      <ul className="rows"><li><Link href="/missed"><span><b>{t('Missed prayers and fasts')}</b><small>{t('Count the fasts you will make up')}</small></span><Icon name="right" size={20} /></Link></li><li><Link href="/zakat"><span><b>{t('Zakat')}</b><small>{t('Work out what you owe')}</small></span><Icon name="right" size={20} /></Link></li></ul>
    </div>
  )
}
