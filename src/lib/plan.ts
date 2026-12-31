import type { Now } from '../../shared/prayer'
import { dayNumber } from '../../shared/time'
import { k } from './lang'
import type { DayLog } from './store'

export interface Task { id: string; name: string; hint: string; to: string }
const T: Record<string, Task> = {
  morning: { id: 'morning', name: k('Morning duas'), hint: k('After Fajr'), to: '/duas/morning' },
  evening: { id: 'evening', name: k('Evening duas'), hint: k('From Asr to Maghrib'), to: '/duas/evening' },
  tasbeeh: { id: 'tasbeeh', name: k('100 tasbeeh'), hint: k('At any time'), to: '/tasbeeh' },
  learn: { id: 'learn', name: k('Learn from a dua'), hint: k('A few minutes'), to: '/learn' },
  kahf: { id: 'surah-18', name: k('Surah Al-Kahf'), hint: k('Every Friday'), to: '/surahs/18' },
  mulk: { id: 'surah-67', name: k('Surah Al-Mulk'), hint: k('Before you sleep'), to: '/surahs/67' },
  sleep: { id: 'sleep', name: k('Duas before sleep'), hint: k('When you lie down'), to: '/duas/sleep' },
}
export const isFriday = (key: string) => (dayNumber(key) + 4) % 7 === 5
/** The small daily list. Friday has one more. */
export const tasks = (key: string): Task[] => [T.morning, T.learn, ...(isFriday(key) ? [T.kahf] : []), T.evening, T.tasbeeh, T.mulk, T.sleep]
export const isDone = (t: Task, log: DayLog) => log.done.includes(t.id) || (t.id === 'tasbeeh' && log.tasbih >= 100)

/** The one thing that fits this time of day best, or nothing when it is all done. */
export function bestNow(now: number, info: Now, key: string, log: DayLog): Task | null {
  const { day } = info, open = (t: Task) => !isDone(t, log)
  const list = now < day.fajr || now >= day.isha ? [T.mulk, T.sleep]
    : now < day.dhuhr ? [T.morning, ...(isFriday(key) ? [T.kahf] : []), T.learn]
    : now < day.asr ? [...(isFriday(key) ? [T.kahf] : []), T.learn, T.tasbeeh]
    : now < day.maghrib ? [T.evening, T.tasbeeh] : [T.evening, T.tasbeeh, T.learn]
  return list.find(open) ?? null
}
