import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const at = (hhmm: string, day = '2027-01-08') => new Date(`${day}T${hhmm}:00+06:00`)
const seed = (page: Page, s: object) => page.addInitScript((x) => { if (!localStorage.getItem('islamic-app')) localStorage.setItem('islamic-app', JSON.stringify({ v: 1, ...x })) }, s)
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('islamic-app')!))
/** Wait until the service worker runs this page, so offline use is ready. */
const ready = (page: Page) => page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })) })

test('tasbeeh: 33 taps finish a round, the count survives a reload, reset can be undone', async ({ page }) => {
  await page.goto('/tasbeeh'); const beads = page.getByRole('button', { name: /Count one SubhanAllah/ })
  for (let i = 0; i < 32; i++) await beads.tap()
  await expect(page.locator('.number')).toHaveText(/^32of 33Round 1$/)
  await beads.tap(); await expect(page.locator('.number')).toHaveText(/^33of 33Round 1 finished$/); await expect(page.getByRole('button', { name: 'Next: Alhamdulillah' })).toBeVisible()
  await beads.tap(); await expect(page.locator('.number')).toHaveText(/^1of 33Round 2$/)
  await page.reload(); await expect(page.locator('.number')).toHaveText(/^1of 33Round 2$/)
  await page.getByRole('button', { name: 'Reset' }).tap(); await expect(page.locator('.number')).toHaveText(/^0of 33Round 1$/)
  await page.getByRole('button', { name: 'Undo' }).tap(); await expect(page.locator('.number')).toHaveText(/^1of 33Round 2$/)
  await beads.press('Space'); await expect(page.locator('.number')).toHaveText(/^2of 33/)
})
test('tasbeeh: very fast taps are all counted and the beads end in the right place', async ({ page }) => {
  await page.goto('/tasbeeh'); await page.locator('.count').waitFor()
  await page.evaluate(() => { const b = document.querySelector('.count')!; for (let i = 0; i < 20; i++) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })) })
  await expect(page.locator('.number b')).toHaveText('20')
  const spots = () => page.locator('.bead').evaluateAll((x) => x.map((g) => g.getAttribute('transform')).sort().join()); let a = await spots()
  await expect.poll(async () => { const b = await spots(), same = a === b; a = b; return same }).toBe(true)
  expect(new Set(a.split('translate')).size).toBeGreaterThan(8)
})
test('duas: search, daily filter, counting and learning', async ({ page }) => {
  await page.goto('/duas'); await expect(page.getByRole('link', { name: /Graves and funerals/ })).toBeVisible()
  await page.getByRole('button', { name: 'Daily' }).tap(); await expect(page.getByRole('link', { name: /Graves and funerals/ })).toHaveCount(0); await expect(page.getByRole('link', { name: /^Morning/ })).toBeVisible()
  await page.getByRole('button', { name: 'All', exact: true }).tap(); await page.getByRole('searchbox').fill('grave'); await expect(page.getByText(/\d+ found/)).toBeVisible()
  await page.getByRole('searchbox').fill('zzzz'); await expect(page.getByText(/Nothing found/)).toBeVisible()
  await page.goto('/duas/after-prayer'); const first = page.locator('.dua').first(), say = first.locator('.said'); const times = Number(/of (\d+)/.exec((await say.getAttribute('aria-label'))!)![1])
  for (let i = 0; i < times; i++) await say.tap()
  await expect(say).toHaveText('Done'); await expect(page.getByRole('progressbar')).toContainText('1 of'); await page.reload(); await expect(page.locator('.said').first()).toHaveText('Done')
})
test('today: marks a prayer, offers the duas after it, and remembers', async ({ page }) => {
  await page.clock.setFixedTime(at('16:10')); await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asr')
  await page.getByRole('button', { name: 'I have prayed Asr' }).tap(); await expect(page.getByRole('link', { name: 'Read the duas after prayer' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /^Maghrib/ })).toBeDisabled(); await page.reload(); await expect(page.getByRole('checkbox', { name: /^Asr/ })).toBeChecked()
  expect((await saved(page)).days['2027-01-08'].prayers).toEqual(['asr'])
})
test('today: after midnight still belongs to the evening before', async ({ page }) => {
  await page.clock.setFixedTime(at('00:20', '2027-01-09')); await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Isha'); await expect(page.getByText('Pray before Fajr')).toBeVisible()
  await page.getByRole('button', { name: 'I have prayed Isha' }).tap(); await page.getByRole('checkbox', { name: 'Duas before sleep done' }).tap()
  const s = await saved(page); expect(Object.keys(s.days)).toEqual(['2027-01-08']); expect(s.days['2027-01-08'].prayers).toEqual(['isha'])
})
test('today: a normal running clock redraws once a minute, not all the time', async ({ page }) => {
  await page.goto('/'); await page.locator('#story').waitFor(); await page.waitForTimeout(2500)
  const busy = await page.evaluate(async () => { let changes = 0; const m = new MutationObserver((x) => { changes += x.length }); m.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 1000) { await new Promise((r) => setTimeout(r, 0)); n++ } m.disconnect(); return { changes, n } })
  expect(busy.n).toBeGreaterThan(25); expect(busy.changes).toBeLessThan(30)
})
test('language: Bangla is chosen once, stays, and changes back', async ({ page }) => {
  await page.clock.setFixedTime(at('16:10')); await page.goto('/'); await page.getByRole('button', { name: 'বাংলা' }).tap()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('আসর'); await expect(page.locator('html')).toHaveAttribute('lang', 'bn'); await expect(page.locator('.tip-lang')).toHaveCount(0)
  await page.reload(); await expect(page.getByRole('button', { name: 'আসর পড়েছি' })).toBeVisible(); await expect(page.locator('.five')).toContainText('৩:৫')
  await page.goto('/settings'); await page.getByRole('button', { name: 'English' }).tap(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings'); expect((await saved(page)).lang).toBe('en')
})
test('prayer: another district changes the times and stays chosen', async ({ page }) => {
  await page.clock.setFixedTime(at('10:00')); await page.goto('/prayer'); const times = page.getByRole('table'); const dhaka = await times.innerText()
  await page.getByLabel('Your district').selectOption({ label: 'Sylhet' }); await expect(times).not.toHaveText(dhaka); const sylhet = await times.innerText()
  await page.reload(); await expect(page.getByLabel('Your district').locator('option:checked')).toHaveText('Sylhet'); expect(await times.innerText()).toBe(sylhet)
  await page.getByRole('button', { name: 'Next day' }).tap(); await expect(page.getByText('Saturday 9 January')).toBeVisible()
})
test('learn: hide, check and plan the next look at a dua', async ({ page }) => {
  await page.clock.setFixedTime(at('10:00')); await page.goto('/learn/dua/guide-knowledge')
  await page.getByRole('button', { name: 'I can follow it' }).tap(); await page.getByRole('button', { name: 'Now from memory' }).tap(); await expect(page.locator('[data-hidden]')).toHaveCount(3)
  await page.locator('[data-hidden]').first().tap(); await expect(page.locator('[data-hidden]')).toHaveCount(2); await page.getByRole('button', { name: 'Yes, I knew it' }).tap()
  await expect(page.getByRole('status').filter({ hasText: 'MashaAllah' })).toContainText('Saturday 9 January'); expect((await saved(page)).days['2027-01-08'].done).toContain('learn')
})
test('offline: the app opens, and a sound played once plays again without internet', async ({ page, context }) => {
  await page.goto('/learn/stories/shepherd'); await ready(page); const live = page.locator('.player .round[aria-label="Pause"]')
  await page.locator('.actions').getByRole('button', { name: /Listen to/ }).tap(); await expect(live).toBeVisible(); await expect(page.locator('.player small')).toHaveText('Computer voice')
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('audio')).keys()).length)).toBe(1)
  await context.setOffline(true); await page.reload(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('He looked after sheep')
  await page.locator('.actions').getByRole('button', { name: /Listen to/ }).tap(); await expect(page.locator('.player small')).toHaveText('Computer voice')
  await page.getByRole('link', { name: 'Surahs' }).last().tap(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Surahs'); await page.goto('/surahs/67'); await expect(page.locator('.verses li')).toHaveCount(30)
  // something never played says so in plain words
  await page.getByRole('button', { name: /Listen to Surah/ }).tap(); await expect(page.locator('.player small')).toContainText('Check your internet')
})
test('alerts: turns on, sends the choices, shows an alert', async ({ page, context }) => {
  await context.grantPermissions(['notifications']); await seed(page, { district: 47 }); const sent: any[] = []
  await page.route('**/api/config', (r) => r.fulfill({ json: { ready: true, key: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM' } }))
  await page.route('**/api/subscribe', (r) => { sent.push([r.request().method(), r.request().postDataJSON()]); return r.fulfill({ json: { ok: true } }) })
  await page.addInitScript(() => { const s = { endpoint: 'https://fcm.googleapis.com/x', options: {}, unsubscribe: async () => true, toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'a', auth: 'b' } }) }; let on = false; PushManager.prototype.subscribe = async () => { on = true; return s as any }; PushManager.prototype.getSubscription = async () => (on ? (s as any) : null) })
  await page.goto('/prayer'); await ready(page); await page.getByRole('button', { name: 'Turn on alerts' }).tap(); await expect(page.getByRole('button', { name: 'Send a test alert' })).toBeVisible()
  expect(sent[0][0]).toBe('POST'); expect(sent[0][1].district).toBe(47); expect(sent[0][1].prefs.left).toBe(20)
  await page.getByRole('button', { name: '30 min' }).tap(); await expect.poll(() => sent.length).toBe(2); expect(sent[1][1].prefs.left).toBe(30)
  const cdp = await context.newCDPSession(page); let id = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { id = e.registrations[0]?.registrationId ?? id }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => id).not.toBe('')
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(page.url()).origin, registrationId: id, data: JSON.stringify({ title: 'Asr time has started', body: 'Until 5:28 pm.', url: '/prayer', tag: 'asr-start' }) })
  await expect.poll(() => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.data.url]))).toEqual([['Asr time has started', '/prayer']])
})

const PAGES = ['/', '/tasbeeh', '/duas', '/duas/evening', '/surahs', '/surahs/93', '/learn', '/learn/dua/guide-knowledge', '/learn/names', '/learn/stories', '/learn/stories/uhudwounds', '/learn/hadith', '/prayer', '/settings', '/nothing']
// These only look at the page, so they skip the offline worker and run faster
test.describe('look', () => {
test.use({ serviceWorkers: 'block' })
for (const path of PAGES) for (const [theme, lang] of [['light', 'en'], ['dark', 'en'], ['light', 'bn']]) test(`page ${path} is easy to read and use, ${theme}, ${lang}`, async ({ page }) => {
  await seed(page, { theme, lang, district: 47 }); await page.setViewportSize({ width: 320, height: 640 }); const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message))
  await page.goto(path); await page.locator('h1').first().waitFor(); await page.waitForTimeout(350)
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bad.push('wider than the screen')
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  for (const v of r.violations) bad.push(`${v.id} (${v.nodes.length}) ${v.nodes[0].target} ${v.nodes[0].any[0]?.message ?? ''}`)
  expect(bad).toEqual([])
})
for (const [time, sky] of [['05:40', 'fajr'], ['09:00', 'morning'], ['13:00', 'dhuhr'], ['16:30', 'asr'], ['17:45', 'maghrib'], ['21:00', 'isha']]) test(`the ${sky} sky has readable text`, async ({ page }) => {
  await page.clock.setFixedTime(at(time)); await page.goto('/'); await expect(page.locator('.sky')).toHaveAttribute('data-sky', sky)
  const r = await new AxeBuilder({ page }).include('.sky').withRules(['color-contrast']).analyze(); expect(r.violations.flatMap((v) => v.nodes.map((n) => `${n.target} ${n.any[0]?.message}`))).toEqual([])
})
})
