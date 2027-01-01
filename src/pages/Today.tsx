import { Suspense, useState } from 'react'
import { Link } from 'wouter'
import { PRAYERS, dayTimes, prayerNow, waqts, type PrayerId } from '../../shared/prayer'
import { fastsFor } from '../../shared/hijri'
import { MIN, addDays, dhaka, pickDaily } from '../../shared/time'
import { playDua, playVoice } from '../lib/audio'
import { useNow } from '../lib/clock'
import { files, useData } from '../lib/data'
import { clock, hm, islamicDate, longDate, prayer, span, t } from '../lib/lang'
import { another, prophetOf } from '../lib/prophets'
import { bestNow, isDone, tasks } from '../lib/plan'
import { isApple, isInstalled, tellDone } from '../lib/push'
import { OWED } from '../lib/state'
import { daysUntil, fastingNow, ramadanMonth } from '../lib/ramadan'
import { appDay, dayLog, islamicDay, set, streak, toggleDone, togglePrayer, usePlace, useStore } from '../lib/store'
import { DistrictPicker, nameOf } from '../ui/DistrictPicker'
import { Countdown, IftarDua } from '../ui/Fasting'
import { ExtraToday } from '../ui/Extras'
import { Icon } from '../ui/Icon'
import { Languages } from '../ui/Languages'
import { MoonAsk } from '../ui/Moon'
import { Sky, skyName } from '../ui/Sky'
import { SurahDay } from '../ui/SurahDay'
import { Arabic, Check, Latin, PlayButton, Sheet, Source, quoted } from '../ui/bits'

export function markPrayer(id: PrayerId, key: string, done: boolean) { togglePrayer(id, key); tellDone(`${key}:${id}`, done) }

function Header({ now }: { now: number }) {
  const place = usePlace(), chosen = useStore((s) => s.district), [open, setOpen] = useState(false)
  const info = prayerNow(now, place), key = appDay(now, place), log = useStore((s) => dayLog(s, key))
  const times = waqts(key === info.day.key ? info.day : dayTimes(key, place)), w = info.current ?? info.late
  const prayed = !!w && log.prayers.includes(w.id), next = info.next
  return (
    <section className="sky" data-sky={skyName(info, now)} aria-label={t('Prayer now')}>
      <div className="sky-top">
        <button type="button" className="chip-dark" onClick={() => setOpen(true)}><Icon name="pin" size={18} />{chosen === null ? t('Choose district') : nameOf(place)}</button>
        <Link href="/settings" className="chip-dark icon-only" aria-label={t('Settings')}><Icon name="gear" size={20} /></Link>
      </div>
      <Sky now={now} info={info} />
      <div className="land">
        <div className="now">
          <h1>{prayer(w ? w.id : next.id)}</h1>
          <p className="left">{info.current ? t('{time} left', { time: span(info.current.end - now) }) : info.late ? t('Pray before Fajr') : t('in {time}', { time: span(next.start - now) })}</p>
        </div>
        <p className="until">
          {info.current ? (next.start === w!.end ? t('Until {time}, when {name} starts.', { time: clock(w!.end), name: prayer(next.id) }) : `${w!.id === 'isha' ? t('Best before {time}.', { time: clock(w!.end) }) : t('Ends at {time}.', { time: clock(w!.end) })} ${t('{name} is at {time}.', { name: prayer(next.id), time: clock(next.start) })}`) : info.late ? t('The best time for Isha has passed, but you can pray it until {time}.', { time: clock(now < info.day.dawn ? info.day.dawn : info.day.nextDawn) }) : `${t('Starts at {time}.', { time: clock(next.start) })}${now > info.day.sunrise + 20 * MIN && now < info.day.dhuhr - 15 * MIN ? ` ${t('This is a good time for duha prayer.')}` : ''}`}
        </p>
        {w && (prayed
          ? <Link href="/duas/after-prayer" className="btn btn-sun"><Icon name="hands" size={20} />{t('Read the duas after prayer')}</Link>
          : <button type="button" className="btn btn-sun" onClick={() => markPrayer(w.id, w.day, true)}><Icon name="check" size={20} />{t('I have prayed {name}', { name: prayer(w.id) })}</button>)}
        <ul className="five">
          {times.map((x) => {
            const on = log.prayers.includes(x.id), soon = x.start > now
            return <li key={x.id} data-now={x.id === w?.id || undefined}><button type="button" role="checkbox" aria-checked={on} disabled={soon} aria-label={`${prayer(x.id)}, ${clock(x.start)}, ${soon ? t('not yet') : on ? t('prayed') : t('not marked')}`} onClick={() => markPrayer(x.id, key, !on)}><b>{prayer(x.id)}</b><i><Icon name="check" size={18} /></i><span>{hm(x.start)}</span></button></li>
          })}
        </ul>
        <Link href="/prayer" className="land-link">{t('All times and alerts')}<Icon name="right" size={18} /></Link>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Where are you?')}><DistrictPicker onPick={() => setOpen(false)} /><p className="hint">{t('Prayer times are worked out for your district.')}</p></Sheet>
    </section>
  )
}
function Plan({ now }: { now: number }) {
  const place = usePlace(), info = prayerNow(now, place), key = appDay(now, place), log = useStore((s) => dayLog(s, key)), days = useStore((s) => streak(s, key))
  const moon = useStore((s) => s.moon), list = tasks(key, moon), best = bestNow(now, info, key, log, moon), n = list.filter((x) => isDone(x, log)).length
  return (
    <section className="block" aria-labelledby="plan">
      <div className="row-head"><div><h2 id="plan">{longDate(key)}</h2><Link href="/fasts" className="islamic"><Icon name="moon" size={18} />{islamicDate(islamicDay(now, place), moon)}</Link></div><p>{t('{n} of {all} done', { n, all: list.length })}</p></div>
      {best && <Link href={best.to} className="best"><span><small>{t('Good to do now')}</small><b>{t(best.name)}</b></span><Icon name="next" /></Link>}
      <ul className="tasks">
        {list.map((x) => { const on = isDone(x, log), name = t(x.name); return <li key={x.id} data-on={on || undefined}><Check on={on} label={t('{name} done', { name })} onClick={() => toggleDone(x.id, key)} disabled={x.id === 'tasbeeh' && log.tasbih >= 100} /><Link href={x.to}><span><b>{name}</b><small>{x.id === 'tasbeeh' && log.tasbih > 0 ? t('{n} counted today', { n: log.tasbih }) : t(x.hint)}</small></span><Icon name="right" size={20} /></Link></li> })}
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
      <p><b>{days === 1 ? t('1 day in a row') : days > 1 ? t('{n} days in a row', { n: days }) : t('Your week of prayers')}</b><small>{days > 0 ? t('with all five prayers. MashaAllah.') : total ? t('{n} prayers marked. Every one counts.', { n: total }) : t('Mark a prayer above when you have prayed it.')}</small></p>
      <ol aria-label={t('Prayers marked in the last seven days')}>{keys.map((k) => { const done = all[k]?.prayers ?? []; return <li key={k} aria-label={t('{date}: {n} of 5', { date: longDate(k), n: done.length })}>{PRAYERS.map((p) => <i key={p} data-on={done.includes(p) || undefined} />)}<span aria-hidden="true">{[...new Intl.Segmenter().segment(longDate(k))][0].segment}</span></li> })}</ol>
    </div>
  )
}
function Daily({ dayKey }: { dayKey: string }) {
  const h = pickDaily(useData('hadith'), dayKey), lesson = pickDaily(useData('lessons'), dayKey), name = pickDaily(useData('names'), dayKey), story = pickDaily(useData('stories'), dayKey), dua = useData('duas').duas.find((d) => d.id === lesson.dua)!
  return (
    <>
      <section className="hadith-day" aria-labelledby="hadith">
        <div className="row-head"><h2 id="hadith">{t('Hadith of the day')}</h2><PlayButton id={`hadith:${h.id}`} label={t('the hadith')} start={() => playVoice(`hadith:${h.id}`, t('Hadith of the day'), t('Computer voice'))} /></div>
        {h.who && <p className="who">{h.who.replace(/[:,]$/, '')}:</p>}
        <blockquote data-long={h.text.length > 260 || undefined}>{quoted(h.text)}</blockquote>
        <Source text={h.ref} url={h.url} />
      </section>
      <section className="block" aria-labelledby="dua">
        <div className="row-head"><h2 id="dua">{t('Learn this dua today')}</h2><PlayButton id={dua.id} label={dua.title} start={() => playDua(dua)} /></div>
        <h3>{dua.title}</h3><Arabic>{dua.ar}</Arabic><Latin>{dua.la}</Latin><p>{dua.en}</p>
        <Link href={`/learn/dua/${dua.id}`} className="btn">{t('Learn it step by step')}</Link>
      </section>
      <section className="name-day" aria-labelledby="name">
        <h2 id="name">{t('Name of Allah for today')}</h2>
        <Arabic big>{name.ar}</Arabic>
        <p className="name-la">{name.la}</p><p><b>{name.en}.</b> {name.live}</p>
        <div className="actions"><PlayButton id={`name:${name.n}`} label={name.la} text={t('Listen')} start={() => playVoice(`name:${name.n}`, name.la, t('Computer voice'))} /><Link href="/learn/names" className="btn btn-soft">{t('All 99 names')}</Link></div>
      </section>
      <section className="block story-day" aria-labelledby="story">
        <div className="row-head"><h2 id="story">{t('From his life ﷺ')}</h2><PlayButton id={`story:${story.id}`} label={t('the story')} start={() => playVoice(`story:${story.id}`, story.title, t('Computer voice'))} /></div>
        <h3>{story.title}</h3><p className="hint">{story.when}</p><p>{story.body}</p><p className="lesson"><b>{t('What we learn:')}</b> {story.lesson}</p>
        <Link href={`/learn/stories/${story.id}`} className="text-link">{t('Read the hadith behind it')}<Icon name="right" size={18} /></Link>
      </section>
    </>
  )
}
/** One moment from the life of an earlier prophet. Everyone gets the same one each day, and can ask for another. */
function Prophet({ dayKey }: { dayKey: string }) {
  const list = useData('prophets'), [other, setOther] = useState<string | null>(null), s = list.find((x) => x.id === other) ?? prophetOf(list, dayKey)
  return (
    <section className="block prophet-day" aria-labelledby="prophet">
      <div className="row-head"><h2 id="prophet">{t('From the lives of the prophets')}</h2><PlayButton id={`prophet:${s.id}`} label={t('the story')} start={() => playVoice(`prophet:${s.id}`, s.title, t('Computer voice'))} /></div>
      <div className="prophet-text" aria-live="polite" key={s.id}><p className="who">{s.kind}</p><h3>{s.title}</h3><p className="hint">{s.when}</p><p>{s.body}</p><p className="lesson"><b>{t('What we learn:')}</b> {s.lesson}</p></div>
      <div className="actions"><Link href={`/learn/prophets/${s.id}`} className="btn btn-soft">{t('Read the verses behind it')}</Link><button type="button" className="btn btn-soft" onClick={() => setOther(another(list, s.id).id)}><Icon name="swap" size={18} />{t('Another story')}</button></div>
    </section>
  )
}
/** Things that are not needed every day. */
function More({ now }: { now: number }) {
  const place = usePlace(), moon = useStore((s) => s.moon), owed = useStore((s) => OWED.reduce((n, id) => n + (s.owed[id]?.left ?? 0), 0)), today = dhaka(now).key, r = ramadanMonth(islamicDay(now, place), moon), f = fastingNow(now, place, moon), left = daysUntil(today, r.start)
  let fast = today; for (let i = 0; i < 60 && !fastsFor(fast, moon).fasts.length; i++) fast = addDays(fast, 1)
  const rows = [
    ['/ramadan', t('Ramadan'), f ? t('Day {n}', { n: f.d }) : r.when === 'before' ? (left === 1 ? t('1 day to go') : t('{n} days to go', { n: left })) : t('See your days')],
    ['/fasts', t('Islamic date and fasts'), t('Next sunnah fast: {date}', { date: fast === today ? t('Today') : fast === addDays(today, 1) ? t('Tomorrow') : longDate(fast) })],
    ['/missed', t('Missed prayers and fasts'), owed ? t('{n} left to make up', { n: owed }) : t('Keep count and make them up')],
    ['/zakat', t('Zakat'), t('Work out what you owe')],
  ]
  return <section className="block" aria-labelledby="more"><h2 id="more">{t('More')}</h2><ul className="rows">{rows.map(([to, name, hint]) => <li key={to}><Link href={to}><span><b>{name}</b><small>{hint}</small></span><Icon name="right" size={20} /></Link></li>)}</ul></section>
}
/** One tip at a time: first the language, then the home screen. */
function Tip() {
  const off = useStore((s) => s.tipOff), chosen = useStore((s) => s.lang)
  if (!chosen) return <aside className="tip tip-lang"><b>Choose your language · <span lang="bn">ভাষা বেছে নিন</span></b><Languages /></aside>
  if (off || isInstalled()) return null
  return (
    <aside className="tip"><div><b>{t('Keep Noor on your home screen')}</b><p>{isApple() ? t('In Safari, tap Share, then "Add to Home Screen". Alerts on iPhone only work after this.') : t('Open your browser menu, then tap "Add to Home screen" or "Install app".')}</p></div><button type="button" className="round plain" aria-label={t('Hide this tip')} onClick={() => set({ tipOff: true })}><Icon name="close" size={20} /></button></aside>
  )
}
/** All the texts of this page, asked for together. Without this each one would wait for the one before it. */
const TEXTS = ['surahs', 'hadith', 'lessons', 'names', 'stories', 'duas', 'prophets'] as const
export default function Today() {
  for (const k of TEXTS) files[k]().catch(() => {}) // a failed load is shown by the section that needs it
  const now = useNow(), place = usePlace(), key = appDay(now, place), moon = useStore((s) => s.moon), f = fastingNow(now, place, moon), day = dayTimes(dhaka(now).key, place), fasting = fastsFor(day.key, moon).ramadan
  return <><Header now={now} /><div className="fringe" data-sky={skyName(prayerNow(now, place), now)} /><Tip /><MoonAsk now={now} />{f && <Countdown f={f} now={now} place={place} link />}{fasting && <IftarDua now={now} maghrib={day.maghrib} />}<Plan now={now} /><ExtraToday now={now} /><Suspense fallback={<div className="wait" />}><div className="block"><SurahDay dayKey={key} /></div><More now={now} /><Daily dayKey={key} /><Prophet dayKey={key} /></Suspense></>
}
