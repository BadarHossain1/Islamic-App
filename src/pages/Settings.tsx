import { useRef, useState } from 'react'
import { Link } from 'wouter'
import { k, longDate, num, t } from '../lib/lang'
import { isApple, isInstalled, saveSoon } from '../lib/push'
import { isDay } from '../lib/state'
import { getState, packed, set, unpack, useStore, type State } from '../lib/store'
import { DistrictPicker } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Languages } from '../ui/Languages'
import { Arabic, Head, Sheet, Switch, say } from '../ui/bits'

const THEMES: [State['theme'], string][] = [['auto', k('Like my phone')], ['light', k('Light')], ['dark', k('Dark')]], SIZES: [number, string][] = [[0.85, k('Small')], [1, k('Normal')], [1.2, k('Large')], [1.4, k('Extra large')]]
const steps = () => isApple() ? [t('Open this page in Safari.'), t('Tap the Share button at the bottom.'), t('Tap "Add to Home Screen", then "Add".'), t('Open Noor from the new icon.')] : [t('Open this page in Chrome.'), t('Tap the three dots at the top right.'), t('Tap "Add to Home screen" or "Install app".'), t('Open Noor from the new icon.')]
const MAX_FILE = 20_000_000
/** A file with everything the app remembers, to keep safe or to open on another phone. */
function Move() {
  const input = useRef<HTMLInputElement>(null), [found, setFound] = useState<ReturnType<typeof unpack>>(null), [bad, setBad] = useState(false)
  const save = () => {
    const file = packed(), url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' })), a = document.createElement('a')
    a.href = url; a.download = `noor-${file.saved.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); say(t('Saved as {name}. Send it to your new phone.', { name: a.download }))
  }
  const read = async (f?: File) => { if (input.current) input.current.value = ''; if (!f) return; const x = f.size < MAX_FILE ? unpack(await f.text().catch(() => '')) : null; setBad(!x); setFound(x) }
  const replace = () => { const old = getState(); set(found!.data); setFound(null); saveSoon(() => {}); say(t('Your data is back.'), () => { set(old); saveSoon(() => {}) }) }
  const d = found?.data, sum = (n: number[]) => n.reduce((a, b) => a + b, 0), day = found?.saved.slice(0, 10)
  const inside: [string, number][] = d ? [[t('Prayers marked'), sum(Object.values(d.days).map((x) => x.prayers.length))], [t('Tasbeeh counted'), sum(Object.values(d.beads).map((b) => b.total))], [t('Duas you started to learn'), Object.keys(d.lessons).length], [t('Names learned'), d.names.length], [t('My duas'), d.favs.length], [t('Days fasted'), Object.values(d.fasts).filter((x) => x === 'yes').length], [t('Left to make up'), sum(Object.values(d.owed).map((x) => x?.left ?? 0))]] : []
  return (
    <><h3>{t('Move to a new phone')}</h3><p>{t('Save a file here, send it to your new phone, and open it there on this same page. The file can also hold your zakat amounts, so keep it private.')}</p>
      <div className="actions"><button type="button" className="btn" onClick={save}><Icon name="save" size={20} />{t('Save my data')}</button><button type="button" className="btn btn-soft" onClick={() => input.current?.click()}><Icon name="load" size={20} />{t('Bring my data back')}</button></div>
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label={t('Bring my data back')} onChange={(e) => read(e.target.files?.[0])} />
      {bad && <p className="error" role="alert">{t('This is not a file from Noor, or it is damaged. Nothing was changed.')}</p>}
      <Sheet open={!!d} onClose={() => setFound(null)} title={t('What is in this file')}>{d && <>
        {isDay(day) && <p className="hint">{t('Saved on {date}', { date: longDate(day) })}</p>}
        <dl className="inside">{inside.map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{num(n)}</dd></div>)}</dl>
        <p>{t('This replaces what Noor remembers on this phone. Alerts stay as they are here.')}</p>
        <div className="actions"><button type="button" className="btn" onClick={replace}>{t('Replace')}</button><button type="button" className="btn btn-soft" onClick={() => setFound(null)}>{t('Cancel')}</button></div></>}</Sheet></>
  )
}
export default function Settings() {
  const s = useStore((x) => x)
  return (
    <div className="page">
      <Head title={t('Settings')} back={t('Today')} to="/" />
      <section><h2>{t('Language')}</h2><Languages /></section>
      <section><h2>{t('Place')}</h2><DistrictPicker /><Link href="/prayer#alerts" className="text-link"><Icon name="bell" size={18} />{t('Prayer alerts')}</Link></section>
      <section><h2>{t('Look')}</h2><div className="seg wrap" role="group" aria-label={t('Colours')}>{THEMES.map(([v, n]) => <button key={v} type="button" aria-pressed={s.theme === v} onClick={() => set({ theme: v })}>{t(n)}</button>)}</div>
        <h3>{t('Arabic text size')}</h3><div className="seg wrap" role="group" aria-label={t('Arabic text size')}>{SIZES.map(([v, n]) => <button key={v} type="button" aria-pressed={s.size === v} onClick={() => set({ size: v })}>{t(n)}</button>)}</div><Arabic>رَبِّ زِدْنِي عِلْمًا</Arabic>
        <Switch label={t('Show the English spelling')} hint={t('How the Arabic sounds, in English letters')} on={s.latin} onChange={(latin) => set({ latin })} /><Switch label={t('Read the English after the Arabic')} hint={t('When you listen to a dua')} on={s.english} onChange={(english) => set({ english })} /></section>
      {!isInstalled() && <section><h2>{t('Put Noor on your home screen')}</h2><ol className="steps">{steps().map((x) => <li key={x}>{x}</li>)}</ol></section>}
      <section><h2>{t('Your counts')}</h2><p>{t('Your counts, prayers and progress are kept only on this phone. If you delete the app or clear your browser data, they are gone.')}</p><Move /></section>
      <section><h2>{t('Where everything comes from')}</h2>
        <ul className="plain-list">
          <li><b>{t('Duas')}:</b> {t('Hisnul Muslim (Fortress of the Muslim). Each dua shows its hadith or Quran reference.')}</li><li><b>{t('Hadith')}:</b> {t("Bukhari, Muslim and An-Nawawi's Forty, word for word in English translation.")}</li>
          <li><b>{t('Quran')}:</b> {t('the Arabic text of the Mushaf, with an English translation of the meaning. Recited by Mishary Alafasy, from everyayah.com.')}</li><li><b>{t('Dua recordings')}:</b> {t('hisnmuslim.com. English, a few short Arabic phrases and the 99 names use a computer voice.')}</li>
          <li><b>{t('Stories, lessons and memory hints')}:</b> {t('short summaries written for this app. The quote in each story is from its source.')}</li>
        </ul>
        <p>{t('If you see a mistake, please tell the person who shared this app with you. For questions about rulings, ask a scholar you trust.')}</p></section>
    </div>
  )
}
