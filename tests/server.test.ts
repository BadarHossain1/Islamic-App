import { beforeEach, describe, expect, it } from 'vitest'
import { createECDH, randomBytes } from 'node:crypto'
import { encrypt, generateVAPIDKeys } from 'web-push'
import { setEnv } from '../server/env'
import { config, done, okEndpoint, subscribe, test as testAlert, tick, unsubscribe } from '../server/handlers'
import { MemoryStore, subId } from '../server/store'
import type { Message, Sender } from '../server/push'
import { DEFAULT_ALERTS } from '../shared/alerts'
import { dayTimes } from '../shared/prayer'
import { MIN, dhaka } from '../shared/time'
import districts from '../src/data/districts.json'

const DHAKA = districts.find((d) => d.name === 'Dhaka')!, SYLHET = districts.find((d) => d.name === 'Sylhet')!
const EP = 'https://fcm.googleapis.com/fcm/send/abc', KEYS = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }
const post = (b: unknown) => new Request('https://x.test/api', { method: 'POST', body: JSON.stringify(b) })
const call = (secret = 's3cret') => new Request('https://x.test/api/tick', { headers: { authorization: `Bearer ${secret}` } })
let store: MemoryStore, out: { to: string; msg: Message }[]
const fake: Sender = async (s, msg) => { out.push({ to: s.endpoint, msg }); return s.endpoint.endsWith('dead') ? 'gone' : 'sent' }
const join = (endpoint = EP, district = DHAKA.id, prefs: unknown = DEFAULT_ALERTS) => subscribe(post({ subscription: { endpoint, keys: KEYS }, district, prefs }))
beforeEach(() => { store = new MemoryStore(); out = []; setEnv({ store, vapid: { subject: 'https://x.test', ...generateVAPIDKeys() }, cronSecret: 's3cret' }) })

describe('server', () => {
  it('only accepts real push services', () => {
    for (const ok of [EP, 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-sg2p.notify.windows.com/w/?token=x']) expect(okEndpoint(ok)).toBe(true)
    for (const no of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.com/x', 'https://a@fcm.googleapis.com/x', 'https://evilpush.apple.com.x/', 5, null]) expect(okEndpoint(no)).toBe(false)
  })
  it('saves, updates and removes a phone', async () => {
    expect((await join()).status).toBe(200); await join(EP, SYLHET.id); expect(await store.count()).toBe(1); expect((await store.get(subId(EP)))!.district).toBe(SYLHET.id)
    await unsubscribe(post({ endpoint: EP })); expect(await store.count()).toBe(0)
  })
  it('refuses bad requests', async () => {
    expect((await subscribe(post({}))).status).toBe(400); expect((await join(EP, 999)).status).toBe(400); expect((await subscribe(new Request('https://x.test', { method: 'POST', body: '{' }))).status).toBe(400)
    expect((await tick(call('wrong'), Date.now(), fake)).status).toBe(401); expect((await tick(new Request('https://x.test'), Date.now(), fake)).status).toBe(401)
  })
  it('sends the Asr alert to Dhaka in the exact minute, and to Sylhet at its own time', async () => {
    await join(EP + '1', DHAKA.id); await join(EP + '2', SYLHET.id)
    const a = dayTimes('2027-02-10', DHAKA).asr, b = dayTimes('2027-02-10', SYLHET).asr; expect(a).not.toBe(b)
    await tick(call(), a - MIN, fake); out = []; await tick(call(), a, fake)
    expect(out.map((o) => [o.to, o.msg.title])).toEqual([[EP + '1', 'Asr time has started']])
    out = []; store.last = b - MIN; await tick(call(), b, fake); expect(out.map((o) => o.to)).toEqual([EP + '2'])
  })
  it('never sends twice, and catches up after a short gap', async () => {
    await join(); const a = dayTimes('2027-02-10', DHAKA).asr
    store.last = a - 4 * MIN; await tick(call(), a + 2 * MIN, fake); await tick(call(), a + 2 * MIN, fake); await tick(call(), a + 3 * MIN, fake)
    expect(out.filter((o) => o.msg.tag === 'asr-start')).toHaveLength(1)
  })
  it('does not send old alerts after a long break', async () => {
    await join(); const d = dayTimes('2027-02-10', DHAKA); store.last = d.dhuhr - MIN; await tick(call(), d.asr - 30 * MIN, fake); expect(out.find((o) => o.msg.tag === 'dhuhr-start')).toBeUndefined()
  })
  it('skips "minutes left" once the prayer is marked done', async () => {
    await join(); const key = dhaka(Date.now()).key; const t = dayTimes(key, DHAKA).sunset - 20 * MIN
    await done(post({ endpoint: EP, key: `${key}:asr` })); store.last = t - MIN; await tick(call(), t, fake); expect(out).toEqual([])
    await done(post({ endpoint: EP, key: `${key}:asr`, done: false })); store.last = t - MIN; await tick(call(), t, fake); expect(out).toHaveLength(1)
  })
  it('forgets phones that no longer exist', async () => { await join(EP + 'dead'); const a = dayTimes('2027-02-10', DHAKA).asr; store.last = a - MIN; await tick(call(), a, fake); expect(await store.count()).toBe(0) })
  it('limits test alerts', async () => { await join(); expect((await testAlert(post({ endpoint: EP }), fake)).status).toBe(200); expect((await testAlert(post({ endpoint: EP }), fake)).status).toBe(429) })
  it('says when alerts are not set up', async () => { setEnv(null); expect(await config().json()).toEqual({ ready: false, key: null }); expect((await join()).status).toBe(503) })
  it('the real library can encrypt our message for a phone key', () => {
    const phone = createECDH('prime256v1'); phone.generateKeys()
    const r = encrypt(phone.getPublicKey('base64url'), randomBytes(16).toString('base64url'), JSON.stringify({ title: 'Asr', body: 'ﷺ' }), 'aes128gcm') as any
    expect(r.cipherText.length).toBeGreaterThan(50)
  })
})
