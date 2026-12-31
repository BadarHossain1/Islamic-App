import { createHash } from 'node:crypto'
import type { AlertPrefs } from '../shared/alerts.js'

export interface Sub { endpoint: string; keys: { p256dh: string; auth: string }; district: number; prefs: AlertPrefs; done: string[]; tested?: number }
export interface Store {
  get(id: string): Promise<Sub | null>
  put(id: string, s: Sub): Promise<void>
  remove(id: string): Promise<void>
  all(): Promise<[string, Sub][]>
  count(): Promise<number>
  /** Saves `now` as the last run and returns the run before it. One step, so two timers never send the same alert twice. */
  swapLastTick(now: number): Promise<number | null>
}
export const subId = (endpoint: string) => createHash('sha256').update(endpoint).digest('hex').slice(0, 24)

export class MemoryStore implements Store {
  subs = new Map<string, Sub>(); last: number | null = null
  async get(id: string) { return this.subs.get(id) ?? null }
  async put(id: string, s: Sub) { this.subs.set(id, structuredClone(s)) }
  async remove(id: string) { this.subs.delete(id) }
  async all() { return [...this.subs] }
  async count() { return this.subs.size }
  async swapLastTick(now: number) { const old = this.last; this.last = now; return old }
}

/** Upstash Redis over plain HTTPS, so no extra package is needed. */
export class RedisStore implements Store {
  constructor(private url: string, private token: string) {}
  private async run<T>(...cmd: (string | number)[]): Promise<T> {
    const r = await fetch(this.url, { method: 'POST', headers: { Authorization: `Bearer ${this.token}` }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(8000) })
    const j = (await r.json()) as { result: T; error?: string }
    if (!r.ok || j.error) throw new Error(`Database error: ${j.error ?? r.status}`)
    return j.result
  }
  async get(id: string) { const v = await this.run<string | null>('HGET', 'subs', id); return v ? (JSON.parse(v) as Sub) : null }
  async put(id: string, s: Sub) { await this.run('HSET', 'subs', id, JSON.stringify(s)) }
  async remove(id: string) { await this.run('HDEL', 'subs', id) }
  async all() {
    const flat = await this.run<string[]>('HGETALL', 'subs'); const out: [string, Sub][] = []
    for (let i = 0; i < flat.length; i += 2) out.push([flat[i], JSON.parse(flat[i + 1])])
    return out
  }
  async count() { return this.run<number>('HLEN', 'subs') }
  async swapLastTick(now: number) { const v = await this.run<string | null>('SET', 'tick:last', now, 'GET'); return v ? Number(v) : null }
}
