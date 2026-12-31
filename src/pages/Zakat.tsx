import { hijri } from '../../shared/hijri'
import { useNow } from '../lib/clock'
import { islamicDate, k, longDate, month, num, taka, t } from '../lib/lang'
import { daysUntil } from '../lib/ramadan'
import { MONEY, NO_ZAKAT, type Zakat as Form } from '../lib/state'
import { islamicDay, set, usePlace, useStore } from '../lib/store'
import { LIMIT, amount, nextDate, workOut } from '../lib/zakat'
import { Proof } from '../ui/Proof'
import { Head, say } from '../ui/bits'

type Id = (typeof MONEY)[number]
const FIELDS: { title: string; list: [Id, string, string?][] }[] = [
  { title: k('What you own'), list: [['cash', k('Money, in taka'), k('Cash, bank, mobile wallet, savings, and money people will pay back to you')], ['goods', k('Goods for sale, in taka'), k('What your stock would sell for today')]] },
  { title: k('Gold and silver'), list: [['gold', k('Gold, in bhori'), k('Jewellery too, as in the Hanafi school')], ['goldPrice', k('Price of 1 bhori of gold today')], ['silver', k('Silver, in bhori')], ['silverPrice', k('Price of 1 bhori of silver today')]] },
  { title: k('What you owe'), list: [['debts', k('Debts to pay now, in taka'), k('Bills, and loan payments that are due')]] },
]
const put = (c: Partial<Form>) => set((s) => ({ zakat: { ...s.zakat, ...c } }))
export default function Zakat() {
  const z = useStore((s) => s.zakat), moon = useStore((s) => s.moon), key = islamicDay(useNow(), usePlace()), r = workOut(z), filled = MONEY.some((id) => z[id]), h = hijri(key, moon), next = z.day && nextDate(key, z.day, moon), left = next ? daysUntil(key, next) : 0
  const clear = () => { const old = z; put({ ...NO_ZAKAT, day: z.day, by: z.by }); say(t('All amounts are cleared.'), () => put(old)) }
  return (
    <div className="page">
      <Head title={t('Zakat')} back={t('Today')} to="/"><p>{t('For money, gold, silver and goods you have had for one Islamic year. Nothing you type leaves this phone.')}</p></Head>
      {FIELDS.map((f) => <fieldset key={f.title} className="money"><legend>{t(f.title)}</legend>{f.list.map(([id, name, hint]) => <div key={id}><label htmlFor={id}>{t(name)}</label>{hint && <small id={`${id}-hint`}>{t(hint)}</small>}<input id={id} type="text" inputMode="decimal" autoComplete="off" maxLength={18} aria-describedby={hint ? `${id}-hint` : undefined} aria-invalid={(!!z[id].trim() && !amount(z[id]) && !/^[0০.]+$/.test(z[id].trim())) || undefined} placeholder={num(0)} value={z[id]} onChange={(e) => put({ [id]: e.target.value })} /></div>)}</fieldset>)}
      <section><h2>{t('The limit (nisab)')}</h2><p>{t('Zakat is due when what you have reaches this limit.')}</p>
        <div className="seg wrap" role="group" aria-label={t('The limit (nisab)')}><button type="button" aria-pressed={z.by === 'silver'} onClick={() => put({ by: 'silver' })}>{t('Silver, {n} bhori', { n: LIMIT.silver })}</button><button type="button" aria-pressed={z.by === 'gold'} onClick={() => put({ by: 'gold' })}>{t('Gold, {n} bhori', { n: LIMIT.gold })}</button></div>
        <p className="hint">{t('Silver is the lower limit, so it is the safer choice.')}</p></section>
      <section className="zakat-sum" aria-live="polite" aria-labelledby="sum"><h2 id="sum">{t('Your zakat')}</h2>
        {!filled ? <p>{t('Type your amounts above and the answer comes here.')}</p>
          : r.need ? <p>{r.need === 'goldPrice' ? t('Type the price of 1 bhori of gold first.') : t('Type the price of 1 bhori of silver first.')}</p>
          : <><p className="zakat-due">{taka(r.due)}</p><p>{r.due ? t('This is 2.5% of {total}.', { total: taka(r.total) }) : t('You have {total}. This is below the limit, so no zakat is due now.', { total: taka(r.total) })}</p><p className="hint">{t('The limit today is {limit}.', { limit: taka(r.limit) })}</p></>}
      </section>
      {filled && <button type="button" className="btn btn-soft" onClick={clear}>{t('Clear the amounts')}</button>}
      <section><h2>{t('Your zakat date')}</h2><p>{t('Zakat is counted on the same Islamic date each year.')}</p>
        <div className="date-pick"><label><span>{t('Day')}</span><select value={z.day?.d ?? ''} onChange={(e) => put({ day: { d: +e.target.value, m: z.day?.m ?? h.m } })}><option value="" disabled>{t('Choose')}</option>{Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{num(i + 1)}</option>)}</select></label>
          <label><span>{t('Month')}</span><select value={z.day?.m ?? ''} onChange={(e) => put({ day: { m: +e.target.value, d: z.day?.d ?? h.d } })}><option value="" disabled>{t('Choose')}</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{month(i + 1)}</option>)}</select></label></div>
        {next ? <p>{left ? t('Next time: {date}, in {n} days.', { date: longDate(next), n: left }) : t('Your zakat date is today.')}</p> : <button type="button" className="btn btn-soft" onClick={() => put({ day: { m: h.m, d: h.d } })}>{t('Use today, {date}', { date: islamicDate(key, moon, true) })}</button>}
      </section>
      <section><Proof id="zakat" /><p className="hint">{t('Two hundred dirhams of silver is about 52.5 bhori, and twenty dinars of gold is about 7.5 bhori.')} {t('This is a help for counting, not a ruling. Land, crops, shares and loans have their own rules, so please ask a scholar about your own case.')}</p></section>
    </div>
  )
}
