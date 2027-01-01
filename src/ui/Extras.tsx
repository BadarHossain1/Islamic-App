import { Link } from 'wouter'
import type { Extra, Slot } from '../lib/extra'
import { doneId, rest, slots, suggest } from '../lib/extra'
import { clock, t } from '../lib/lang'
import { appDay, dayLog, toggleDone, usePlace, useStore } from '../lib/store'
import { Icon } from './Icon'
import { Check } from './bits'

export const timeText = (s: Slot) => (s.state === 'now' ? t('Until {time}', { time: clock(s.to) }) : s.state === 'later' ? t('From {time}', { time: clock(s.from) }) : t('Its time has passed today'))
/** What to say while there are no extra prayers. Before the fard of Fajr its sunnah is the only one. */
export const stopText = (stop: number, list: Slot[]) => list.some((s) => s.state === 'now') ? t('Until {time}, only the Sunnah of Fajr, before the fard.', { time: clock(stop) }) : t('No extra prayers from now until {time}.', { time: clock(stop) })
/** The day, its extra prayers, and the end of a time when there are none. */
export function useExtras(now: number) {
  const place = usePlace(), key = appDay(now, place), log = useStore((s) => dayLog(s, key)), moon = useStore((s) => s.moon)
  return { key, log, list: slots(now, key, place, moon, log), stop: rest(now, key, place, log) }
}
/** Today: what extra prayer you can pray now, and what comes next. */
export function ExtraToday({ now }: { now: number }) {
  const { key, log, list, stop } = useExtras(now), { soon, any } = suggest(list, key)
  const row = (x: Extra, hint: string, live = false) => { const id = doneId(x), on = log.done.includes(id), name = t(x.name); return <li key={x.id} data-on={on || undefined}><Check on={on} label={t('{name} done', { name })} onClick={() => toggleDone(id, key)} /><Link href={`/extra#${x.id}`}><span><b>{name}</b><small>{t(x.rakats)}</small><small>{hint}</small></span>{live && !on && <em className="tag">{t('Now')}</em>}<Icon name="right" size={20} /></Link></li> }
  return (
    <section className="block" aria-labelledby="extra">
      <h2 id="extra">{t('Extra prayers')}</h2>
      {stop && <p className="hint">{stopText(stop, list)}</p>}
      <ul className="tasks">{soon.map((s) => row(s.x, timeText(s), s.state === 'now'))}{row(any, t(any.when))}</ul>
      <Link href="/extra" className="text-link">{t('All extra prayers')}<Icon name="right" size={18} /></Link>
    </section>
  )
}
