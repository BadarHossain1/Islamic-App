import { Link } from 'wouter'
import { k, t } from '../lib/lang'
import { isApple, isInstalled } from '../lib/push'
import { set, useStore, type State } from '../lib/store'
import { DistrictPicker } from '../ui/DistrictPicker'
import { Icon } from '../ui/Icon'
import { Languages } from '../ui/Languages'
import { Arabic, Head, Switch } from '../ui/bits'

const THEMES: [State['theme'], string][] = [['auto', k('Like my phone')], ['light', k('Light')], ['dark', k('Dark')]], SIZES: [number, string][] = [[0.85, k('Small')], [1, k('Normal')], [1.2, k('Large')], [1.4, k('Extra large')]]
const steps = () => isApple() ? [t('Open this page in Safari.'), t('Tap the Share button at the bottom.'), t('Tap "Add to Home Screen", then "Add".'), t('Open Noor from the new icon.')] : [t('Open this page in Chrome.'), t('Tap the three dots at the top right.'), t('Tap "Add to Home screen" or "Install app".'), t('Open Noor from the new icon.')]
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
      <section><h2>{t('Your counts')}</h2><p>{t('Your counts, prayers and progress are kept only on this phone. If you delete the app or clear your browser data, they are gone.')}</p></section>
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
