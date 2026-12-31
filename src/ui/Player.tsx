import { setRepeat, setSlow, stop, toggle, usePlayer } from '../lib/audio'
import { t } from '../lib/lang'
import { set, useStore } from '../lib/store'
import { Icon } from './Icon'

/** The sound bar above the menu. It stays while you move between pages. */
export function Player() {
  const p = usePlayer((x) => x), english = useStore((s) => s.english)
  if (!p.track) return null
  const live = p.status === 'playing' || p.status === 'loading', part = p.list[p.i], many = p.track.ar.length > 1
  const from = !part ? '' : part.url.startsWith('/audio/') ? (part.lang === 'en' && p.track.en.length ? t('English, computer voice') : t('Computer voice')) : part.url.includes('hisnmuslim') ? t('Recording from hisnmuslim.com') : many ? (part.verse ? t('Verse {n}, Mishary Alafasy', { n: part.verse }) : t('Bismillah, Mishary Alafasy')) : t('Mishary Alafasy')
  const sub = p.status === 'error' ? t('Could not play. Check your internet, then tap play.') : p.status === 'loading' ? t('Loading') : from
  return (
    <section className="player" aria-label={t('Now playing')} data-error={p.status === 'error' || undefined}>
      <button type="button" className="round solid" aria-label={live ? t('Pause') : t('Play')} onClick={toggle}><Icon name={live ? 'pause' : 'play'} size={18} /></button>
      <div className="player-text"><b>{p.track.title}</b><small role="status">{sub}</small></div>
      {p.track.en.length > 0 && <button type="button" className="mini" aria-pressed={english} aria-label={t('Also read the English')} onClick={() => { set({ english: !english }); if (part?.lang === 'en') stop() }}>{t('EN')}</button>}
      <button type="button" className="mini" aria-pressed={p.slow} aria-label={t('Slower')} data-slow onClick={() => setSlow(!p.slow)}>{t('¾×')}</button>
      <button type="button" className="mini" aria-pressed={p.repeat} aria-label={t('Repeat')} onClick={() => setRepeat(!p.repeat)}><Icon name="repeat" size={18} /></button>
      <button type="button" className="mini" aria-label={t('Stop')} onClick={stop}><Icon name="close" size={18} /></button>
    </section>
  )
}
