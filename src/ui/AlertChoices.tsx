import { Link } from 'wouter'
import { SEHRI_LAST, type AlertPrefs } from '../../shared/alerts'
import { t } from '../lib/lang'
import { saveSoon, useAlertStatus } from '../lib/push'
import { set, useStore } from '../lib/store'
import { Icon } from './Icon'
import { Switch, say } from './bits'

export const changeAlerts = (c: Partial<AlertPrefs>) => { set((s) => ({ alerts: { ...s.alerts, ...c } })); saveSoon(() => say(t('Saved on this phone, but the alert server could not be reached. Open the app again when you are online.'))) }
/** The choices can be made at any time, but nothing arrives until alerts are on. */
export const AlertsOff = () => (useAlertStatus() === 'on' ? null : <Link href="/prayer#alerts" className="text-link"><Icon name="bell" size={18} />{t('Alerts are off on this phone. Turn them on')}</Link>)

const WAKE = [0, 30, 45, 60, 90]
export function RamadanAlerts() {
  const a = useStore((s) => s.alerts)
  return (
    <fieldset><legend>{t('Alerts in Ramadan')}</legend>
      <p>{t('Wake me for sehri, before it ends:')}</p>
      <div className="seg wrap" role="group" aria-label={t('Wake me for sehri, before it ends:')}>{WAKE.map((m) => <button key={m} type="button" aria-pressed={a.sehri === m} onClick={() => changeAlerts({ sehri: m })}>{m ? t('{n} min', { n: m }) : t('Off')}</button>)}</div>
      <Switch label={t('Sehri ends soon')} hint={t('{n} minutes before the end', { n: SEHRI_LAST })} on={a.sehriEnd} onChange={(sehriEnd) => changeAlerts({ sehriEnd })} />
      <Switch label={t('Iftar')} hint={t('Comes in place of the Maghrib alert')} on={a.iftar} onChange={(iftar) => changeAlerts({ iftar })} />
      <p className="hint">{t('Please set an alarm on your phone for sehri too. Battery saver can make an alert late.')}</p>
    </fieldset>
  )
}
export function FastAlert() {
  const f = useStore((s) => s.alerts.fasts)
  return (
    <div className="timed"><Switch label={t('Remind me of sunnah fasts')} hint={t('The evening before')} on={f.on} onChange={(on) => changeAlerts({ fasts: { ...f, on } })} />
      <input type="time" aria-label={t('Time for {name}', { name: t('Remind me of sunnah fasts') })} value={f.time} disabled={!f.on} onChange={(e) => e.target.value && changeAlerts({ fasts: { ...f, time: e.target.value } })} /></div>
  )
}
