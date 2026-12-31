import { useEffect, useState } from 'react'
import { DEFAULT_ALERTS, type AlertPrefs } from '../../shared/alerts'
import { PRAYERS, dayTimes, prayerNow } from '../../shared/prayer'
import { addDays, dhaka } from '../../shared/time'
import { useNow } from '../lib/clock'
import { clock, k, longDate, prayer, span, t, weekday } from '../lib/lang'
import { saveSoon, sendTest, turnOff, turnOn, useAlertStatus } from '../lib/push'
import { set, usePlace, useStore } from '../lib/store'
import { DistrictPicker, nameOf } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Head, Switch, say } from '../ui/bits'

const LEFT = [0, 10, 15, 20, 30, 45], failed = () => say(t('Saved on this phone, but the alert server could not be reached. Open the app again when you are online.'))
const change = (c: Partial<AlertPrefs>) => { set((s) => ({ alerts: { ...s.alerts, ...c } })); saveSoon(failed) }
const TIMED = [['learn', k('Something new to learn'), k('Every day')], ['surah', k('Surah Al-Mulk'), k('Every night')], ['sleep', k('Duas before sleep'), k('Every night')], ['kahf', k('Surah Al-Kahf'), k('Every Friday')]] as const

function Alerts() {
  const status = useAlertStatus(), a = useStore((s) => s.alerts), chosen = useStore((s) => s.district), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const run = async (f: () => Promise<void>, ok?: string) => { setBusy(true); setError(''); try { await f(); if (ok) say(ok) } catch (e) { setError((e as Error).message) } setBusy(false) }
  const WHY = {
    checking: k('Checking this phone.'), unsupported: k('This browser cannot show alerts. Open Noor in Chrome on Android, or Safari on iPhone.'), off: k('Get told when a prayer starts and again before it ends, plus morning and evening duas, Surah Al-Mulk at night and Al-Kahf on Fridays. You choose which ones.'), on: k('Alerts are on for this phone.'),
    install: k('On iPhone, alerts work after you add Noor to your home screen: in Safari tap Share, then "Add to Home Screen". Then open Noor from there and come back to this page.'),
    notready: k('Alerts are not set up on this site yet, or you are offline.'), blocked: k('Alerts are blocked for Noor. Open your phone settings, find Noor or your browser under Notifications, and allow them. Then open Noor again.'),
  }[status]
  return (
    <section id="alerts" className="alerts"><h2>{t('Alerts')}</h2><p>{t(WHY)}</p>
      {(status === 'off' || status === 'on') && <div className="actions">
        {status === 'off' ? <button type="button" className="btn" data-state={busy ? 'loading' : undefined} disabled={busy || chosen === null} onClick={() => run(turnOn, t('Alerts are on'))}><Icon name="bell" size={20} />{busy ? t('Turning on') : t('Turn on alerts')}</button>
          : <><button type="button" className="btn" disabled={busy} onClick={() => run(sendTest, t('Sent. It should arrive in a few seconds.'))}><Icon name="bell" size={20} />{t('Send a test alert')}</button><button type="button" className="btn btn-soft" disabled={busy} onClick={() => run(turnOff, t('Alerts are off'))}>{t('Turn off')}</button></>}
      </div>}
      {status === 'off' && chosen === null && <p className="hint">{t('Choose your district first, so the times are right.')}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {status === 'on' && <>
      <fieldset><legend>{t('When a prayer starts')}</legend>{PRAYERS.map((p) => <Switch key={p} label={prayer(p)} on={a.start[p]} onChange={(v) => change({ start: { ...a.start, [p]: v } })} />)}</fieldset>
      <fieldset><legend>{t('Before a prayer ends')}</legend><div className="seg wrap" role="group" aria-label={t('Minutes before the end')}>{LEFT.map((m) => <button key={m} type="button" aria-pressed={a.left === m} onClick={() => change({ left: m })}>{m ? t('{n} min', { n: m }) : t('Off')}</button>)}</div><p className="hint">{t('If you mark the prayer as prayed in time, this alert does not come.')}</p></fieldset>
      <fieldset><legend>{t('Daily reminders')}</legend>
        <Switch label={t('Morning duas')} hint={t('30 minutes after Fajr starts')} on={a.morning} onChange={(v) => change({ morning: v })} /><Switch label={t('Evening duas')} hint={t('30 minutes after Asr starts')} on={a.evening} onChange={(v) => change({ evening: v })} />
        {TIMED.map(([id, name, when]) => { const x = a[id] ?? DEFAULT_ALERTS[id]; return <div key={id} className="timed"><Switch label={t(name)} hint={t(when)} on={x.on} onChange={(on) => change({ [id]: { ...x, on } })} /><input type="time" aria-label={t('Time for {name}', { name: t(name) })} value={x.time} disabled={!x.on} onChange={(e) => e.target.value && change({ [id]: { ...x, time: e.target.value } })} /></div> })}
      </fieldset>
      </>}
      <p className="hint">{t('Alerts need the internet, and a phone on battery saver can delay them. Please use them as a help, and still keep an eye on the time.')}</p>
    </section>
  )
}
export default function Prayer() {
  const now = useNow(), place = usePlace(), [shift, setShift] = useState(0), key = addDays(dhaka(now).key, shift), d = dayTimes(key, place), n = prayerNow(now, place), w = shift === 0 && n.current && n.current.day === key ? n.current.id : null
  useEffect(() => { if (location.hash === '#alerts') document.getElementById('alerts')?.scrollIntoView() }, [])
  const rows: [string, string, number, string?][] = [['fajr', prayer('fajr'), d.fajr, t('Sehri ends at {time}', { time: clock(d.sehriEnd) })], ['sunrise', t('Sunrise'), d.sunrise, t('Fajr ends')], ['dhuhr', prayer('dhuhr'), d.dhuhr], ['asr', prayer('asr'), d.asr], ['maghrib', prayer('maghrib'), d.maghrib, t('Iftar')], ['isha', prayer('isha'), d.isha, t('Best before {time}', { time: clock(d.midnight) })]]
  return (
    <div className="page">
      <Head title={t('Prayer times')} back={t('Today')} to="/"><p>{n.current ? t('{name}: {time} left', { name: prayer(n.current.id), time: span(n.current.end - now) }) : t('{name} in {time}', { name: prayer(n.next.id), time: span(n.next.start - now) })}</p></Head>
      <DistrictPicker />
      <div className="day-step"><button type="button" className="round" aria-label={t('Day before')} onClick={() => setShift(shift - 1)}><Icon name="left" size={20} /></button><p aria-live="polite"><b>{shift === 0 ? t('Today') : shift === 1 ? t('Tomorrow') : weekday(key)}</b><small>{longDate(key)}</small></p><button type="button" className="round" aria-label={t('Next day')} onClick={() => setShift(shift + 1)}><Icon name="right" size={20} /></button></div>
      <table className="times-table"><caption className="sr">{t('Prayer times for {name}', { name: nameOf(place) })}</caption><tbody>{rows.map(([id, name, at, hint]) => <tr key={id} data-now={id === w || undefined} data-quiet={id === 'sunrise' || undefined}><th scope="row">{name}{hint && <small>{hint}</small>}</th><td>{clock(at)}</td></tr>)}</tbody></table>
      <p className="hint">{t('Karachi method, as used in Bangladesh, with Hanafi Asr. The end of sehri and the start of iftar keep a small safe distance, like the Islamic Foundation timetable. If your local mosque has a different time, follow your mosque.')}</p>
      <Alerts />
    </div>
  )
}
