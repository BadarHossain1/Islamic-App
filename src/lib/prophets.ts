import { pickDaily } from '../../shared/time'
import type { Story } from './data'

/** The stories are in the order they happened. This mixes them, so two days in a row are about different prophets. 13 has no common factor with the 33 stories, so each comes once before the list starts again. */
export const STEP = 13
export const mixed = (list: Story[]) => list.map((_, i) => list[(i * STEP) % list.length])
export const prophetOf = (list: Story[], key: string) => pickDaily(mixed(list), key)
/** Any other story than this one. */
export function another(list: Story[], now: string, random = Math.random): Story { const rest = list.filter((s) => s.id !== now); return rest[Math.floor(random() * rest.length)] }
