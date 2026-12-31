import { hijri, type Moon } from '../../shared/hijri'
import { addDays } from '../../shared/time'
import type { Zakat } from './state'

/** The limit (nisab) in bhori. 1 bhori = 11.664 g. */
export const LIMIT = { silver: 52.5, gold: 7.5 }
/** Reads "1,05,000", "১,০৫,০০০" or "2.5". Empty or wrong text counts as 0. */
export function amount(text: string): number {
  const n = Number(text.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[,\s৳]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}
export interface Result { total: number; limit: number; due: number; /** a price that must be typed first */ need: 'goldPrice' | 'silverPrice' | null }
export function workOut(z: Zakat): Result {
  const v = (id: 'cash' | 'goods' | 'gold' | 'goldPrice' | 'silver' | 'silverPrice' | 'debts') => amount(z[id])
  const total = Math.max(0, v('cash') + v('goods') + v('gold') * v('goldPrice') + v('silver') * v('silverPrice') - v('debts'))
  const limit = LIMIT[z.by] * v(z.by === 'gold' ? 'goldPrice' : 'silverPrice')
  const need = (v('gold') || z.by === 'gold') && !v('goldPrice') ? 'goldPrice' : (v('silver') || z.by === 'silver') && !v('silverPrice') ? 'silverPrice' : null
  // 2.5% is one part in forty. Rounded up to a whole taka, never down.
  return { total, limit, due: !need && total > 0 && total >= limit ? Math.ceil(total / 40 - 1e-9) : 0, need }
}
/** The next time this Islamic date comes. In a month of 29 days, the 30th becomes the 29th. */
export function nextDate(key: string, day: { m: number; d: number }, moon: Moon): string {
  for (let i = 0, k = key; i < 400; i++, k = addDays(k, 1)) { const h = hijri(k, moon); if (h.m === day.m && h.d === Math.min(day.d, h.days)) return k }
  return key
}
