import { pickDaily } from '../../shared/time'
import type { SurahInfo } from './data'
import { k } from './lang'
import { isFriday } from './plan'

export interface SurahRow { id: 'friday' | 'guard' | 'pick' | 'night'; name: string; list: SurahInfo[] }
/** The surahs to read on one day. Only the daily pick is our own choice, and it says so. */
export function surahsFor(key: string, all: SurahInfo[]): SurahRow[] {
  const get = (...n: number[]) => n.map((x) => all.find((s) => s.n === x)!)
  return [
    ...(isFriday(key) ? [{ id: 'friday' as const, name: k('Today is Friday'), list: get(18) }] : []),
    { id: 'guard', name: k('Morning and evening, 3 times each'), list: get(112, 113, 114) },
    { id: 'pick', name: k('Our pick for today, for any time'), list: [pickDaily(all.filter((s) => s.when === 'any'), key)] },
    { id: 'night', name: k('Before you sleep'), list: get(67, 32, 109) },
  ]
}
