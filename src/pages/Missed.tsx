import { PRAYERS } from '../../shared/prayer'
import { prayer, t } from '../lib/lang'
import { OWED, type OwedId } from '../lib/state'
import { oweMore, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { NumberBox } from '../ui/NumberBox'
import { Proof } from '../ui/Proof'
import { Head, say } from '../ui/bits'

const nameOf = (id: OwedId) => (id === 'witr' ? t('Witr') : id === 'fasts' ? t('Fasts of Ramadan') : prayer(id))
export default function Missed() {
  const owed = useStore((s) => s.owed), at = (id: OwedId) => owed[id] ?? { left: 0, made: 0 }, made = OWED.reduce((n, id) => n + at(id).made, 0)
  const one = (id: OwedId) => { oweMore(id, -1, 1); navigator.vibrate?.(20); say(t('{name}: one made up', { name: nameOf(id) }), () => oweMore(id, 1, -1)) }
  const row = (id: OwedId) => { const o = at(id), name = nameOf(id); return (
    <li key={id}><span><b>{name}</b><small>{o.made ? t('{n} made up', { n: o.made }) : id === 'witr' ? t('Made up too in the Hanafi school') : t('left to make up')}</small></span>
      <NumberBox value={o.left} label={t('{name}: how many are left', { name })} onSave={(n) => oweMore(id, n - o.left)} />
      <button type="button" className="round" disabled={!o.left} aria-label={t('{name}: I made one up', { name })} onClick={() => one(id)}><Icon name="check" size={20} /></button></li>
  ) }
  return (
    <div className="page">
      <Head title={t('Missed prayers and fasts')} back={t('Today')} to="/"><p>{t('Type how many you owe. If you do not know, write your best guess. Then tap the tick each time you make one up.')}</p></Head>
      {made > 0 && <p className="made"><b>{t('{n} made up so far.', { n: made })}</b> {t('May Allah accept them.')}</p>}
      <section><h2>{t('Prayers')}</h2><ul className="owed">{[...PRAYERS, 'witr' as const].map(row)}</ul><Proof id="missed" /></section>
      <section><h2>{t('Fasts')}</h2><ul className="owed">{row('fasts')}</ul><Proof id="made-up" /></section>
      <p className="hint">{t('The app never adds a missed prayer by itself. How to make up many years of prayers is a question for a scholar you trust.')}</p>
    </div>
  )
}
