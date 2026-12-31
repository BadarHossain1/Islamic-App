import { timingSafeEqual } from 'node:crypto'
import districts from '../src/data/districts.json' with { type: 'json' }
import { cleanPrefs, dueAlerts } from '../shared/alerts.js'
import { MIN, addDays, dhaka } from '../shared/time.js'
import { getEnv } from './env.js'
import { send as realSend, type Sender } from './push.js'
import { subId, type Sub } from './store.js'

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (error: string, status = 400) => json({ error }, status)
const MAX_SUBS = 500
const MAX_CATCH_UP = 10 * MIN

/** Only the real push services of Chrome, Firefox, Apple and Edge. Stops anyone from making our server call other addresses. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(.+\.)?push\.services\.mozilla\.com$/, /^(.+\.)?push\.apple\.com$/, /^(.+\.)?notify\.windows\.com$/]
export function okEndpoint(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 1000) return false
  try { const u = new URL(v); return u.protocol === 'https:' && !u.port && !u.username && PUSH_HOSTS.some((h) => h.test(u.hostname)) } catch { return false }
}
const okKey = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 10 && v.length <= max && /^[\w-]+=*$/.test(v)
async function body(req: Request): Promise<any> {
  const text = await req.text()
  if (text.length > 4000) return null
  try { return JSON.parse(text) } catch { return null }
}

export function config() { const env = getEnv(); return json({ ready: !!env, key: env?.vapid.publicKey ?? null }) }

export async function subscribe(req: Request) {
  const env = getEnv(); if (!env) return fail('Alerts are not set up yet.', 503)
  const b = await body(req), s = b?.subscription
  if (!okEndpoint(s?.endpoint) || !okKey(s?.keys?.p256dh, 120) || !okKey(s?.keys?.auth, 40)) return fail('This phone sent a wrong alert address.')
  if (!districts.some((d) => d.id === b.district)) return fail('Please pick a district.')
  const id = subId(s.endpoint), old = await env.store.get(id)
  if (!old && (await env.store.count()) >= MAX_SUBS) return fail('Too many phones are using alerts.', 429)
  await env.store.put(id, { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, district: b.district, prefs: cleanPrefs(b.prefs), done: old?.done ?? [], tested: old?.tested })
  return json({ ok: true })
}
export async function unsubscribe(req: Request) {
  const env = getEnv(); if (!env) return fail('Alerts are not set up yet.', 503)
  const b = await body(req); if (!okEndpoint(b?.endpoint)) return fail('Wrong alert address.')
  await env.store.remove(subId(b.endpoint)); return json({ ok: true })
}
/** The phone tells us a prayer is done, so the "minutes left" alert for it is not sent. */
export async function done(req: Request) {
  const env = getEnv(); if (!env) return json({ ok: false })
  const b = await body(req)
  if (!okEndpoint(b?.endpoint) || !/^\d{4}-\d\d-\d\d:(fajr|dhuhr|asr|maghrib|isha)$/.test(b?.key)) return fail('Wrong request.')
  const id = subId(b.endpoint), sub = await env.store.get(id); if (!sub) return json({ ok: false })
  const cutoff = addDays(dhaka(Date.now()).key, -1)
  const keep = sub.done.filter((k) => k !== b.key && k.slice(0, 10) >= cutoff)
  await env.store.put(id, { ...sub, done: b.done === false ? keep : [...keep, b.key].slice(-12) })
  return json({ ok: true })
}
export async function test(req: Request, send: Sender = realSend) {
  const env = getEnv(); if (!env) return fail('Alerts are not set up yet.', 503)
  const b = await body(req); if (!okEndpoint(b?.endpoint)) return fail('Wrong alert address.')
  const id = subId(b.endpoint), sub = await env.store.get(id); if (!sub) return fail('Turn alerts on first.', 404)
  if (Date.now() - (sub.tested ?? 0) < 20_000) return fail('Please wait a few seconds and try again.', 429)
  await env.store.put(id, { ...sub, tested: Date.now() })
  const r = await send(sub, { ...(cleanPrefs(sub.prefs).lang === 'bn' ? { title: 'অ্যালার্ট কাজ করছে', body: 'প্রতি ওয়াক্তের শুরুতে আর শেষ হওয়ার আগে আপনাকে জানানো হবে।' } : { title: 'Alerts are working', body: 'You will be told when each prayer starts and before it ends.' }), url: '/prayer', tag: 'test' }, 60, env)
  return r === 'sent' ? json({ ok: true }) : fail('The alert could not be sent. Turn alerts off and on again.', 502)
}

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
/** Called once a minute by an outside timer. Sends everything that became due since the last call. */
export async function tick(req: Request, now = Date.now(), send: Sender = realSend) {
  const env = getEnv(); if (!env) return fail('Alerts are not set up yet.', 503)
  if (!same(req.headers.get('authorization') ?? '', `Bearer ${env.cronSecret}`)) return fail('Not allowed.', 401)
  const last = await env.store.swapLastTick(now)
  const from = Math.max(last ?? now - MIN, now - MAX_CATCH_UP)
  if (from >= now) return json({ sent: 0, gone: 0, failed: 0 })
  const jobs: (() => Promise<void>)[] = []; const n = { sent: 0, gone: 0, failed: 0 }; const dead = new Set<string>()
  const memo = new Map<string, ReturnType<typeof dueAlerts>>()
  for (const [id, sub] of await env.store.all()) {
    const place = districts.find((d) => d.id === sub.district); if (!place) continue
    const k = JSON.stringify([sub.district, sub.prefs, sub.done])
    let due = memo.get(k); if (!due) memo.set(k, (due = dueAlerts(from, now, place, cleanPrefs(sub.prefs), sub.done)))
    for (const e of due) jobs.push(async () => {
      const r = await send(sub as Sub, { title: e.title, body: e.body, url: e.url, tag: e.id.slice(11) }, e.ttl, env); n[r]++
      if (r === 'gone') dead.add(id)
    })
  }
  const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j() }
  await Promise.all(Array.from({ length: 20 }, work))
  await Promise.all([...dead].map((id) => env.store.remove(id)))
  return json(n)
}
