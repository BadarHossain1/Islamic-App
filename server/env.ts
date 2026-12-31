import { MemoryStore, RedisStore, type Store } from './store.js'

export interface Env { store: Store; vapid: { subject: string; publicKey: string; privateKey: string }; cronSecret: string }
let cached: Env | null = null
export const setEnv = (e: Env | null) => { cached = e }

/** Reads the settings from Vercel. Returns null until alerts are set up, and the app then hides the alert switches. */
export function getEnv(): Env | null {
  if (cached) return cached
  const e = process.env
  const url = e.KV_REST_API_URL ?? e.UPSTASH_REDIS_REST_URL, token = e.KV_REST_API_TOKEN ?? e.UPSTASH_REDIS_REST_TOKEN
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject, CRON_SECRET: cronSecret } = e
  if (!publicKey || !privateKey || !subject || !cronSecret) return null
  if (!url || !token) return e.NODE_ENV === 'development' ? (cached = { store: new MemoryStore(), vapid: { subject, publicKey, privateKey }, cronSecret }) : null
  return (cached = { store: new RedisStore(url, token), vapid: { subject, publicKey, privateKey }, cronSecret })
}
