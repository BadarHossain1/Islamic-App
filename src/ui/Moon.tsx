import { cleanMoon, moonQuestion, type Moon } from '../../shared/hijri'
import { dayTimes } from '../../shared/prayer'
import { dhaka } from '../../shared/time'
import { longDate, month, t } from '../lib/lang'
import { saveSoon } from '../lib/push'
import { set, usePlace, useStore } from '../lib/store'
import { Icon } from './Icon'
import { say } from './bits'

const save = (moon: Moon) => { set({ moon }); saveSoon(() => say(t('Saved on this phone, but the alert server could not be reached. Open the app again when you are online.'))) }
/** On the evening of the 29th the app cannot know if the month has 29 or 30 days, so it asks. */
export function MoonAsk({ now }: { now: number }) {
  const place = usePlace(), moon = useStore((s) => s.moon), today = dhaka(now).key, q = moonQuestion(today, now >= dayTimes(today, place).maghrib, moon)
  if (!q) return null
  const answer = (day: string) => { save(cleanMoon({ ...moon, [q.id]: day })); say(t('{month} starts on {date}.', { month: month(q.m), date: longDate(day) }), () => save(moon)) }
  return (
    <section className="moon-ask" aria-labelledby="moon">
      <Icon name="moon" size={28} />
      <div><h2 id="moon">{t('Was the new moon seen?')}</h2><p>{t('Tonight decides when {month} starts. Wait for the news from the Moon Sighting Committee, then answer.', { month: month(q.m) })}</p></div>
      <div className="actions"><button type="button" className="btn" onClick={() => answer(q.seen)}>{t('Yes, it was seen')}</button><button type="button" className="btn btn-soft" onClick={() => answer(q.notSeen)}>{t('No, not seen')}</button></div>
    </section>
  )
}
