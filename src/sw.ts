/// <reference lib="webworker" />
import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { clientsClaim } from 'workbox-core'
import { ExpirationPlugin } from 'workbox-expiration'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { createPartialResponse } from 'workbox-range-requests'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope
self.skipWaiting(); clientsClaim()
precacheAndRoute(self.__WB_MANIFEST); cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/api\//, /^\/audio\//] }))

// Audio: the first play downloads the whole file and keeps it, so it works offline after that.
// Phones ask for a piece of the file at a time, so we cut that piece out of the full copy.
const HOSTS = ['www.hisnmuslim.com', 'everyayah.com']
registerRoute(
  ({ url }) => url.pathname.endsWith('.mp3') && (url.origin === self.location.origin || HOSTS.includes(url.hostname)),
  new CacheFirst({
    cacheName: 'audio',
    plugins: [
      { requestWillFetch: async ({ request }) => new Request(request.url, { mode: 'cors', credentials: 'omit' }) },
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 700, purgeOnQuotaError: true }),
      { handlerWillRespond: async ({ request, response }) => (request.headers.has('range') && response.status === 200 ? createPartialResponse(request, response) : response) },
    ],
  }),
)

self.addEventListener('push', (e) => {
  let m = { title: 'Noor', body: 'Open the app to see your reminder.', url: '/', tag: 'noor' }
  try { m = { ...m, ...e.data?.json() } } catch { /* still show something: phones need every push to be visible */ }
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, tag: m.tag, icon: '/icons/icon-192.png', badge: '/icons/badge-96.png', data: { url: m.url }, renotify: true, vibrate: [120, 60, 120] } as NotificationOptions))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL(e.notification.data?.url ?? '/', self.location.origin).href
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0]
    if (!open) return void (await self.clients.openWindow(url))
    await open.focus(); open.postMessage({ go: new URL(url).pathname })
  })())
})
