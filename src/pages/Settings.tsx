import { Link } from 'wouter'
import { isApple, isInstalled } from '../lib/push'
import { set, useStore, type State } from '../lib/store'
import { DistrictPicker } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Arabic, Head, Switch } from '../ui/bits'

const THEMES: [State['theme'], string][] = [['auto', 'Like my phone'], ['light', 'Light'], ['dark', 'Dark']], SIZES: [number, string][] = [[0.85, 'Small'], [1, 'Normal'], [1.2, 'Large'], [1.4, 'Extra large']]
const steps = () => isApple() ? ['Open this page in Safari.', 'Tap the Share button at the bottom.', 'Tap "Add to Home Screen", then "Add".', 'Open Noor from the new icon.'] : ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap "Add to Home screen" or "Install app".', 'Open Noor from the new icon.']
export default function Settings() {
  const s = useStore((x) => x)
  return (
    <div className="page">
      <Head title="Settings" back="Today" to="/" />
      <section><h2>Place</h2><DistrictPicker /><Link href="/prayer#alerts" className="text-link"><Icon name="bell" size={18} />Prayer alerts</Link></section>
      <section><h2>Look</h2><div className="seg wrap" role="group" aria-label="Colours">{THEMES.map(([v, n]) => <button key={v} type="button" aria-pressed={s.theme === v} onClick={() => set({ theme: v })}>{n}</button>)}</div>
        <h3>Arabic text size</h3><div className="seg wrap" role="group" aria-label="Arabic text size">{SIZES.map(([v, n]) => <button key={v} type="button" aria-pressed={s.size === v} onClick={() => set({ size: v })}>{n}</button>)}</div><Arabic>رَبِّ زِدْنِي عِلْمًا</Arabic>
        <Switch label="Show the English spelling" hint="How the Arabic sounds, in English letters" on={s.latin} onChange={(latin) => set({ latin })} /><Switch label="Read the English after the Arabic" hint="When you listen to a dua" on={s.english} onChange={(english) => set({ english })} /></section>
      {!isInstalled() && <section><h2>Put Noor on your home screen</h2><ol className="steps">{steps().map((t) => <li key={t}>{t}</li>)}</ol></section>}
      <section><h2>Your counts</h2><p>Your counts, prayers and progress are kept only on this phone. If you delete the app or clear your browser data, they are gone.</p></section>
      <section><h2>Where everything comes from</h2>
        <ul className="plain-list">
          <li><b>Duas:</b> Hisnul Muslim (Fortress of the Muslim). Each dua shows its hadith or Quran reference.</li><li><b>Hadith:</b> Bukhari, Muslim and An-Nawawi's Forty, word for word in English translation.</li>
          <li><b>Quran:</b> the Arabic text of the Mushaf, with an English translation of the meaning. Recited by Mishary Alafasy, from everyayah.com.</li><li><b>Dua recordings:</b> hisnmuslim.com. English, a few short Arabic phrases and the 99 names use a computer voice.</li>
          <li><b>Stories, lessons and memory hints:</b> short summaries written for this app. The quote in each story is from its source.</li>
        </ul>
        <p>If you see a mistake, please tell the person who shared this app with you. For questions about rulings, ask a scholar you trust.</p></section>
    </div>
  )
}
