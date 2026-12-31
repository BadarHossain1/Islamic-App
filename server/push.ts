import { sendNotification } from 'web-push'
import type { Env } from './env.js'
import type { Sub } from './store.js'

export interface Message { title: string; body: string; url: string; tag: string }
export type Sender = (sub: Sub, msg: Message, ttl: number, env: Env) => Promise<'sent' | 'gone' | 'failed'>

export const send: Sender = async (sub, msg, ttl, env) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(msg), { TTL: ttl, urgency: 'high', timeout: 8000, vapidDetails: env.vapid })
      return 'sent'
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) return 'gone'
      if (e?.statusCode && e.statusCode < 500 && e.statusCode !== 429) return 'failed'
    }
  }
  return 'failed'
}
