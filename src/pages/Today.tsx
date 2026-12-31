import { Suspense, useState } from 'react'
import { Link } from 'wouter'
import { PRAYERS, PRAYER_NAME, dayTimes, prayerNow, waqts, type PrayerId } from '../../shared/prayer'
import { MIN, addDays, clock, pickDaily } from '../../shared/time'
import { playDua, playVoice } from '../lib/audio'
import { longDate, span, useNow } from '../lib/clock'
import { useData } from '../lib/data'
import { bestNow, isDone, tasks } from '../lib/plan'
import { isApple, isInstalled, tellDone } from '../lib/push'
import { appDay, dayLog, set, streak, toggleDone, togglePrayer, usePlace, useStore } from '../lib/store'
import { DistrictPicker } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Sky, skyName } from '../ui/Sky'
import { Arabic, Check, Latin, PlayButton, Sheet, Source, quoted } from '../ui/bits'

export function markPrayer(id: PrayerId, key: string, done: boolean) { togglePrayer(id, key); tellDone(`${key}:${id}`, done) }

function Header({ now }: { now: number }) {
  const place = usePlace(), chosen = useStore((s) => s.district), [open, setOpen] = useState(false)
  const info = prayerNow(now, place), key = appDay(now, place), log = useStore((s) => dayLog(s, key))
  const times = waqts(key === info.day.key ? info.day : dayTimes(key, place)), w = info.current ?? info.late
  const prayed = !!w && log.prayers.includes(w.id), next = info.next
  return (
    <section className="sky" data-sky={skyName(info, now)} aria-label="Prayer now">
      <div className="sky-top">
        <button type="button" className="chip-dark" onClick={() => setOpen(true)}><Icon name="pin" size={18} />{chosen === null ? 'Choose district' : place.name}</button>
        <Link href="/settings" className="chip-dark icon-only" aria-label="Settings"><Icon name="gear" size={20} /></Link>
      </div>
      <Sky now={now} info={info} />
      <div className="land">
        <div className="now">
          <h1>{w ? PRAYER_NAME[w.id] : PRAYER_NAME[next.id]}</h1>
          <p className="left">{info.current ? `${span(info.current.end - now)} left` : info.late ? 'Pray before Fajr' : `in ${span(next.start - now)}`}</p>
        </div>
        <p className="until">
          {info.current ? (next.start === w!.end ? <>Until {clock(w!.end)}, when {PRAYER_NAME[next.id]} starts.</> : <>{w!.id === 'isha' ? 'Best before' : 'Ends at'} {clock(w!.end)}. {PRAYER_NAME[next.id]} is at {clock(next.start)}.</>) : info.late ? <>The best time for Isha has passed, but you can pray it until {clock(now < info.day.dawn ? info.day.dawn : info.day.nextDawn)}.</> : <>Starts at {clock(next.start)}.{now > info.day.sunrise + 20 * MIN && now < info.day.dhuhr - 15 * MIN && ' This is a good time for duha prayer.'}</>}
        </p>
        {w && (prayed
          ? <Link href="/duas/after-prayer" className="btn btn-sun"><Icon name="hands" size={20} />Read the duas after prayer</Link>
          : <button type="button" className="btn btn-sun" onClick={() => markPrayer(w.id, w.day, true)}><Icon name="check" size={20} />I have prayed {PRAYER_NAME[w.id]}</button>)}
        <ul className="five">
          {times.map((t) => {
            const on = log.prayers.includes(t.id), soon = t.start > now
            return <li key={t.id} data-now={t.id === w?.id || undefined}><button type="button" role="checkbox" aria-checked={on} disabled={soon} aria-label={`${PRAYER_NAME[t.id]}, ${clock(t.start)}, ${soon ? 'not yet' : on ? 'prayed' : 'not marked'}`} onClick={() => markPrayer(t.id, key, !on)}><b>{PRAYER_NAME[t.id]}</b><i><Icon name="check" size={18} /></i><span>{clock(t.start).replace(/ ([ap])m/, '')}</span></button></li>
          })}
        </ul>
        <Link href="/prayer" className="land-link">All times and alerts<Icon name="right" size={18} /></Link>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Where are you?"><DistrictPicker onPick={() => setOpen(false)} /><p className="hint">Prayer times are worked out for your district.</p></Sheet>
    </section>
  )
}
function Plan({ now }: { now: number }) {
  const place = usePlace(), info = prayerNow(now, place), key = appDay(now, place), log = useStore((s) => dayLog(s, key)), days = useStore((s) => streak(s, key))
  const list = tasks(key), best = bestNow(now, info, key, log), n = list.filter((t) => isDone(t, log)).length
  return (
    <section className="block" aria-labelledby="plan">
      <div className="row-head"><h2 id="plan">{longDate(key)}</h2><p>{n} of {list.length} done</p></div>
      {best && <Link href={best.to} className="best"><span><small>Good to do now</small><b>{best.name}</b></span><Icon name="next" /></Link>}
      <ul className="tasks">
        {list.map((t) => { const on = isDone(t, log); return <li key={t.id} data-on={on || undefined}><Check on={on} label={`${t.name} done`} onClick={() => toggleDone(t.id, key)} disabled={t.id === 'tasbeeh' && log.tasbih >= 100} /><Link href={t.to}><span><b>{t.name}</b><small>{t.id === 'tasbeeh' && log.tasbih > 0 ? `${log.tasbih} counted today` : t.hint}</small></span><Icon name="right" size={20} /></Link></li> })}
      </ul>
      <Week days={days} dayKey={key} />
    </section>
  )
}
/** The last seven days, five small marks each. */
function Week({ days, dayKey }: { days: number; dayKey: string }) {
  const all = useStore((s) => s.days), keys = Array.from({ length: 7 }, (_, i) => addDays(dayKey, i - 6))
  const total = keys.reduce((n, k) => n + (all[k]?.prayers.length ?? 0), 0)
  return (
    <div className="week">
      <p><b>{days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} in a row` : 'Your week of prayers'}</b><small>{days > 0 ? 'with all five prayers. MashaAllah.' : total ? `${total} prayers marked. Every one counts.` : 'Mark a prayer above when you have prayed it.'}</small></p>
      <ol aria-label="Prayers marked in the last seven days">{keys.map((k) => { const done = all[k]?.prayers ?? []; return <li key={k} aria-label={`${longDate(k)}: ${done.length} of 5`}>{PRAYERS.map((p) => <i key={p} data-on={done.includes(p) || undefined} />)}<span aria-hidden="true">{longDate(k)[0]}</span></li> })}</ol>
    </div>
  )
}
function Daily({ dayKey }: { dayKey: string }) {
  const h = pickDaily(useData('hadith'), dayKey), lesson = pickDaily(useData('lessons'), dayKey), name = pickDaily(useData('names'), dayKey), story = pickDaily(useData('stories'), dayKey), dua = useData('duas').duas.find((d) => d.id === lesson.dua)!
  return (
    <>
      <section className="hadith-day" aria-labelledby="hadith">
        <div className="row-head"><h2 id="hadith">Hadith of the day</h2><PlayButton id={`hadith:${h.id}`} label="the hadith" start={() => playVoice(`hadith:${h.id}`, 'Hadith of the day', 'Computer voice')} /></div>
        {h.who && <p className="who">{h.who.replace(/[:,]$/, '')}:</p>}
        <blockquote data-long={h.text.length > 260 || undefined}>{quoted(h.text)}</blockquote>
        <Source text={h.ref} url={h.url} />
      </section>
      <section className="block" aria-labelledby="dua">
        <div className="row-head"><h2 id="dua">Learn this dua today</h2><PlayButton id={dua.id} label={dua.title} start={() => playDua(dua)} /></div>
        <h3>{dua.title}</h3><Arabic>{dua.ar}</Arabic><Latin>{dua.la}</Latin><p>{dua.en}</p>
        <Link href={`/learn/dua/${dua.id}`} className="btn">Learn it step by step</Link>
      </section>
      <section className="name-day" aria-labelledby="name">
        <h2 id="name">Name of Allah for today</h2>
        <Arabic big>{name.ar}</Arabic>
        <p className="name-la">{name.la}</p><p><b>{name.en}.</b> {name.live}</p>
        <div className="actions"><PlayButton id={`name:${name.n}`} label={name.la} text="Listen" start={() => playVoice(`name:${name.n}`, name.la, 'Computer voice')} /><Link href="/learn/names" className="btn btn-soft">All 99 names</Link></div>
      </section>
      <section className="block story-day" aria-labelledby="story">
        <div className="row-head"><h2 id="story">From his life ﷺ</h2><PlayButton id={`story:${story.id}`} label="the story" start={() => playVoice(`story:${story.id}`, story.title, 'Computer voice')} /></div>
        <h3>{story.title}</h3><p className="hint">{story.when}</p><p>{story.body}</p><p className="lesson"><b>What we learn:</b> {story.lesson}</p>
        <Link href={`/learn/stories/${story.id}`} className="text-link">Read the hadith behind it<Icon name="right" size={18} /></Link>
      </section>
    </>
  )
}
function InstallTip() {
  const off = useStore((s) => s.tipOff); if (off || isInstalled()) return null
  return (
    <aside className="tip"><div><b>Keep Noor on your home screen</b><p>{isApple() ? 'In Safari, tap Share, then "Add to Home Screen". Alerts on iPhone only work after this.' : 'Open your browser menu, then tap "Add to Home screen" or "Install app".'}</p></div><button type="button" className="round plain" aria-label="Hide this tip" onClick={() => set({ tipOff: true })}><Icon name="close" size={20} /></button></aside>
  )
}
export default function Today() {
  const now = useNow(), place = usePlace(), key = appDay(now, place)
  return <><Header now={now} /><div className="fringe" data-sky={skyName(prayerNow(now, place), now)} /><InstallTip /><Plan now={now} /><Suspense fallback={<div className="wait" />}><Daily dayKey={key} /></Suspense></>
}
