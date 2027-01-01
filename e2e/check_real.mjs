// Checks against the real recording sites, so it is not part of the normal tests. Needs: npm run preview -- --port 4173
import { chromium } from '@playwright/test'
const base = 'http://localhost:4173', b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
const small = async (p) => (await p.locator('.player small').textContent({ timeout: 400 }).catch(() => 'ended'))
const sound = async (name, path, click, wait) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await c.newPage(); await p.goto(base + path)
  await p.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })) })
  await p.locator(click).first().click(); await p.locator('.player .round[aria-label="Pause"]').waitFor({ timeout: 20000 }); const seen = new Set()
  for (let i = 0; i < wait * 4; i++) { seen.add(await small(p)); await p.waitForTimeout(250) }
  const live = await p.locator('[data-live]').count(), kept = await p.evaluate(async () => (await (await caches.open('audio')).keys()).map((r) => r.url.split('/').slice(-2).join('/')))
  console.log(name, '|', [...seen].join(' > '), '| highlighted:', live, '| saved:', kept.join(', ')); await c.close()
}
const wraps = async () => {
  const c = await b.newContext({ viewport: { width: 320, height: 640 } }), p = await c.newPage(), bad = []
  for (const path of ['/', '/tasbeeh', '/duas', '/duas/after-prayer', '/duas/morning', '/duas/sleep', '/surahs/67', '/learn', '/learn/dua/guide-knowledge', '/learn/names', '/learn/stories/shepherd', '/learn/stories/uhud', '/prayer', '/settings']) {
    await p.goto(base + path); await p.locator('h1').first().waitFor(); await p.waitForTimeout(250)
    bad.push(...(await p.$$eval('.btn, .tabs a, .seg button, .back, .text-link, .chip-dark, .chip-night, .land-link', (x, path) => x.filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.height > 8 && q.height < 30 && q.width > 2).map((q) => Math.round(q.bottom / 12))).size > 2 && !e.closest('.tabs') }).map((e) => `${path}: ${e.textContent}`), path)))
  }
  console.log('buttons on two lines:', bad.length ? bad.join(' || ') : 'none'); await c.close()
}
await Promise.all([sound('dua from hisnmuslim.com', '/duas/sleep#sleep-name', '[id="sleep-name"] .round[data-state]', 9), sound('dua from the Quran', '/duas/morning', '.dua .round[data-state]', 4), sound('surah from everyayah.com', '/surahs/112', '.actions .btn', 9), wraps()])
await b.close()
