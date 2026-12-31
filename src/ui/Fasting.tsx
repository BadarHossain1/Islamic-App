import { Suspense } from 'react'
import { Link } from 'wouter'
import { dayTimes, type Place } from '../../shared/prayer'
import { MIN } from '../../shared/time'
import { playDua } from '../lib/audio'
import { useData } from '../lib/data'
import { clock, span, t } from '../lib/lang'
import type { Fasting } from '../lib/ramadan'
import { Icon } from './Icon'
import { Arabic, Latin, PlayButton } from './bits'

/** Time left until sehri ends, or until iftar. Used on Today and on the Ramadan page. */
export function Countdown({ f, now, place, link }: { f: Fasting; now: number; place: Place; link?: boolean }) {
  const d = dayTimes(f.key, place), sehri = f.next === 'sehri'
  return (
    <section className="fasting" aria-label={t('Ramadan')}>
      <p className="fasting-day">{t('Ramadan, day {n} of {all}', { n: f.d, all: f.days })}</p>
      <div><h2>{sehri ? t('Sehri ends in') : t('Iftar in')}</h2><p className="fasting-left">{span(f.at - now)}</p></div>
      <dl><div data-next={sehri || undefined}><dt>{t('Sehri ends')}</dt><dd>{clock(d.sehriEnd)}</dd></div><div data-next={!sehri || undefined}><dt>{t('Iftar')}</dt><dd>{clock(d.maghrib)}</dd></div></dl>
      {link && <Link href="/ramadan" className="land-link">{t('My Ramadan')}<Icon name="right" size={18} /></Link>}
    </section>
  )
}
function Dua() {
  const dua = useData('duas').duas.find((d) => d.id === 'fast-open')!
  return <section className="block iftar-dua" aria-labelledby="iftar"><div className="row-head"><h2 id="iftar">{t('When you have broken your fast')}</h2><PlayButton id={dua.id} label={dua.title} start={() => playDua(dua)} /></div><Arabic>{dua.ar}</Arabic><Latin>{dua.la}</Latin><p>{dua.en}</p></section>
}
/** The dua is on Today from half an hour before iftar until 40 minutes after it. */
export const IftarDua = ({ now, maghrib }: { now: number; maghrib: number }) => (now >= maghrib - 30 * MIN && now < maghrib + 40 * MIN ? <Suspense fallback={null}><Dua /></Suspense> : null)
