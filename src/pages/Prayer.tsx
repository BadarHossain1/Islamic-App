import { useEffect, useState } from 'react'
import { DEFAULT_ALERTS, type AlertPrefs } from '../../shared/alerts'
import { PRAYERS, PRAYER_NAME, dayTimes, prayerNow } from '../../shared/prayer'
import { addDays, clock, dhaka } from '../../shared/time'
import { longDate, span, useNow } from '../lib/clock'
import { saveSoon, sendTest, turnOff, turnOn, useAlertStatus } from '../lib/push'
import { set, usePlace, useStore } from '../lib/store'
import { DistrictPicker } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Head, Switch, say } from '../ui/bits'

const LEFT = [0, 10, 15, 20, 30, 45], failed = () => say('Saved on this phone, but the alert server could not be reached. Open the app again when you are online.')
const change = (c: Partial<AlertPrefs>) => { set((s) => ({ alerts: { ...s.alerts, ...c } })); saveSoon(failed) }
const TIMED = [['learn', 'Something new to learn', 'Every day'], ['surah', 'Surah Al-Mulk', 'Every night'], ['sleep', 'Duas before sleep', 'Every night'], ['kahf', 'Surah Al-Kahf', 'Every Friday']] as const

function Alerts() {
  const status = useAlertStatus(), a = useStore((s) => s.alerts), chosen = useStore((s) => s.district), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const run = async (f: () => Promise<void>, ok?: string) => { setBusy(true); setError(''); try { await f(); if (ok) say(ok) } catch (e) { setError((e as Error).message) } setBusy(false) }
  const WHY = {
    checking: 'Checking this phone.', unsupported: 'This browser cannot show alerts. Open Noor in Chrome on Android, or Safari on iPhone.', off: 'Get told when a prayer starts and again before it ends, plus morning and evening duas, Surah Al-Mulk at night and Al-Kahf on Fridays. You choose which ones.', on: 'Alerts are on for this phone.',
    install: 'On iPhone, alerts work after you add Noor to your home screen: in Safari tap Share, then "Add to Home Screen". Then open Noor from there and come back to this page.',
    notready: 'Alerts are not set up on this site yet, or you are offline.', blocked: 'Alerts are blocked for Noor. Open your phone settings, find Noor or your browser under Notifications, and allow them. Then open Noor again.',
  }[status]
  return (
    <section id="alerts" className="alerts"><h2>Alerts</h2><p>{WHY}</p>
      {(status === 'off' || status === 'on') && <div className="actions">
        {status === 'off' ? <button type="button" className="btn" data-state={busy ? 'loading' : undefined} disabled={busy || chosen === null} onClick={() => run(turnOn, 'Alerts are on')}><Icon name="bell" size={20} />{busy ? 'Turning on' : 'Turn on alerts'}</button>
          : <><button type="button" className="btn" disabled={busy} onClick={() => run(sendTest, 'Sent. It should arrive in a few seconds.')}><Icon name="bell" size={20} />Send a test alert</button><button type="button" className="btn btn-soft" disabled={busy} onClick={() => run(turnOff, 'Alerts are off')}>Turn off</button></>}
      </div>}
      {status === 'off' && chosen === null && <p className="hint">Choose your district first, so the times are right.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {status === 'on' && <>
      <fieldset><legend>When a prayer starts</legend>{PRAYERS.map((p) => <Switch key={p} label={PRAYER_NAME[p]} on={a.start[p]} onChange={(v) => change({ start: { ...a.start, [p]: v } })} />)}</fieldset>
      <fieldset><legend>Before a prayer ends</legend><div className="seg wrap" role="group" aria-label="Minutes before the end">{LEFT.map((m) => <button key={m} type="button" aria-pressed={a.left === m} onClick={() => change({ left: m })}>{m ? `${m} min` : 'Off'}</button>)}</div><p className="hint">If you mark the prayer as prayed in time, this alert does not come.</p></fieldset>
      <fieldset><legend>Daily reminders</legend>
        <Switch label="Morning duas" hint="30 minutes after Fajr starts" on={a.morning} onChange={(v) => change({ morning: v })} /><Switch label="Evening duas" hint="30 minutes after Asr starts" on={a.evening} onChange={(v) => change({ evening: v })} />
        {TIMED.map(([k, name, when]) => { const t = a[k] ?? DEFAULT_ALERTS[k]; return <div key={k} className="timed"><Switch label={name} hint={when} on={t.on} onChange={(on) => change({ [k]: { ...t, on } })} /><input type="time" aria-label={`Time for ${name}`} value={t.time} disabled={!t.on} onChange={(e) => e.target.value && change({ [k]: { ...t, time: e.target.value } })} /></div> })}
      </fieldset>
      </>}
      <p className="hint">Alerts need the internet, and a phone on battery saver can delay them. Please use them as a help, and still keep an eye on the time.</p>
    </section>
  )
}
export default function Prayer() {
  const now = useNow(), place = usePlace(), [shift, setShift] = useState(0), key = addDays(dhaka(now).key, shift), d = dayTimes(key, place), n = prayerNow(now, place), w = shift === 0 && n.current && n.current.day === key ? n.current.id : null
  useEffect(() => { if (location.hash === '#alerts') document.getElementById('alerts')?.scrollIntoView() }, [])
  const rows: [string, string, number, string?][] = [['fajr', 'Fajr', d.fajr, `Sehri ends at ${clock(d.sehriEnd)}`], ['sunrise', 'Sunrise', d.sunrise, 'Fajr ends'], ['dhuhr', 'Dhuhr', d.dhuhr], ['asr', 'Asr', d.asr], ['maghrib', 'Maghrib', d.maghrib, 'Iftar'], ['isha', 'Isha', d.isha, `Best before ${clock(d.midnight)}`]]
  return (
    <div className="page">
      <Head title="Prayer times" back="Today" to="/"><p>{n.current ? `${PRAYER_NAME[n.current.id]}: ${span(n.current.end - now)} left` : `${PRAYER_NAME[n.next.id]} in ${span(n.next.start - now)}`}</p></Head>
      <DistrictPicker />
      <div className="day-step"><button type="button" className="round" aria-label="Day before" onClick={() => setShift(shift - 1)}><Icon name="left" size={20} /></button><p aria-live="polite"><b>{shift === 0 ? 'Today' : shift === 1 ? 'Tomorrow' : longDate(key).split(' ')[0]}</b><small>{longDate(key)}</small></p><button type="button" className="round" aria-label="Next day" onClick={() => setShift(shift + 1)}><Icon name="right" size={20} /></button></div>
      <table className="times-table"><caption className="sr">Prayer times for {place.name}</caption><tbody>{rows.map(([id, name, at, hint]) => <tr key={id} data-now={id === w || undefined} data-quiet={id === 'sunrise' || undefined}><th scope="row">{name}{hint && <small>{hint}</small>}</th><td>{clock(at)}</td></tr>)}</tbody></table>
      <p className="hint">Karachi method, as used in Bangladesh, with Hanafi Asr. The end of sehri and the start of iftar keep a small safe distance, like the Islamic Foundation timetable. If your local mosque has a different time, follow your mosque.</p>
      <Alerts />
    </div>
  )
}
