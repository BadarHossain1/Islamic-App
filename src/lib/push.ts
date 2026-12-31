import { useSyncExternalStore } from 'react'
import { lang, t } from './lang'
import { getState, set } from './store'

export type AlertStatus = 'checking' | 'unsupported' | 'install' | 'notready' | 'blocked' | 'off' | 'on'
export const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

let status: AlertStatus = 'checking', key: string | null = null
const subs = new Set<() => void>()
const put = (s: AlertStatus) => { status = s; subs.forEach((f) => f()) }
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useAlertStatus = () => useSyncExternalStore(listen, () => status)

const call = async (path: string, method: string, data?: unknown) => {
  const r = await fetch(`/api/${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined })
  const out = await r.json().catch(() => null)
  if (!r.ok || !out) throw new Error(out?.error ? t(out.error) : t('The alert server did not answer. Please try again.'))
  return out
}
const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error(t('The app is still getting ready. Close it, open it again and try once more.'))), 8000))])
const save = async (s: PushSubscription) => { const st = getState(); await call('subscribe', 'POST', { subscription: s.toJSON(), district: st.district ?? 0, prefs: { ...st.alerts, lang: lang(), moon: st.moon } }) }

/** Runs when the app opens: checks what this phone can do and refreshes its alert address. */
export async function checkAlerts() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return put(isApple() && !isInstalled() ? 'install' : 'unsupported')
  if (isApple() && !isInstalled()) return put('install')
  try { const c = await call('config', 'GET'); key = c.key; if (!c.ready) return put('notready') } catch { return put(getState().alertsOn ? 'on' : 'notready') }
  if (Notification.permission === 'denied') return put('blocked')
  if (!getState().alertsOn || Notification.permission !== 'granted') return put('off')
  put('on')
  try { await save(await address()) } catch { /* tried again the next time the app opens */ }
}
async function address() {
  const reg = await worker(), old = await reg.pushManager.getSubscription()
  const bytes = Uint8Array.from(atob(key!.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const same = old?.options.applicationServerKey && new Uint8Array(old.options.applicationServerKey).join() === bytes.join()
  if (old && same) return old
  await old?.unsubscribe()
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
}
export async function turnOn() {
  const ok = await Notification.requestPermission()
  if (ok !== 'granted') { put(ok === 'denied' ? 'blocked' : 'off'); return }
  await save(await address()); set({ alertsOn: true }); put('on')
}
export async function turnOff() {
  const s = await (await worker()).pushManager.getSubscription()
  if (s) { await call('subscribe', 'DELETE', { endpoint: s.endpoint }); await s.unsubscribe() }
  set({ alertsOn: false }); put('off')
}
let wait: ReturnType<typeof setTimeout> | undefined
/** Sends changed settings, once the person has stopped tapping. */
export function saveSoon(onFail: () => void) {
  if (status !== 'on') return
  clearTimeout(wait); wait = setTimeout(async () => { try { await save(await address()) } catch { onFail() } }, 800)
}
export async function sendTest() { const s = await address(); await call('test', 'POST', { endpoint: s.endpoint }) }
export async function tellDone(k: string, done: boolean) {
  if (status !== 'on') return
  try { const s = await (await worker()).pushManager.getSubscription(); if (s) await call('done', 'POST', { endpoint: s.endpoint, key: k, done }) } catch { /* the worst case is one extra reminder */ }
}
