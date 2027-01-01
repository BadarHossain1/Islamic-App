import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const at = (hhmm: string, day = '2027-01-08') => new Date(`${day}T${hhmm}:00+06:00`)
const seed = (page: Page, s: object) => page.addInitScript((x) => { if (!localStorage.getItem('islamic-app')) localStorage.setItem('islamic-app', JSON.stringify({ v: 1, ...x })) }, s)
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('islamic-app')!))
/** Things that go past the edge of the screen. The page clips them, so scrollWidth alone does not show it. */
const cut = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.page *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('svg, [aria-hidden=true]') }).slice(0, 3).map((e) => `past the edge: ${e.tagName}.${e.className} ${e.textContent!.slice(0, 30)}`))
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
test('tasbeeh: the number to count to can be changed, and stays', async ({ page }) => {
  await page.goto('/tasbeeh'); const beads = page.locator('.count'); await expect(beads).toContainText('of 33'); for (let i = 0; i < 3; i++) await beads.tap()
  await page.getByRole('button', { name: 'Count to 33. Change the number' }).tap(); for (const n of ['33', '100', '200', '500', '1000']) await expect(page.locator('.goals b', { hasText: new RegExp(`^${n}$`) })).toBeVisible()
  await page.locator('.goals button', { hasText: '1000' }).tap(); await expect(beads).toContainText('of 1000'); await expect(beads.locator('.number b')).toHaveText('3'); await beads.tap(); await expect(beads.locator('.number b')).toHaveText('4')
  await page.reload(); await expect(beads).toContainText('of 1000'); await expect(beads.locator('.number b')).toHaveText('4'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
test('today: extra prayers, surahs for the day and a story of a prophet', async ({ page }) => {
  await seed(page, { lang: 'en' }); await page.clock.setFixedTime(at('10:00')); await page.goto('/'); const extra = page.getByRole('region', { name: 'Extra prayers' })
  await expect(extra).toContainText('Duha'); await expect(extra).toContainText('2 rakats, up to 12'); await expect(extra).toContainText("Jumu'ah"); await extra.getByRole('checkbox', { name: 'Duha done' }).tap(); await expect(extra.getByRole('checkbox', { name: 'Duha done' })).toBeChecked()
  const surahs = page.getByRole('region', { name: 'Surahs for today' }); await expect(surahs.getByRole('link', { name: /Al-Kahf/ })).toBeVisible(); await expect(surahs.getByRole('link')).toHaveCount(8)
  const story = page.getByRole('region', { name: 'From the lives of the prophets' }), first = await story.locator('h3').innerText(); await story.getByRole('button', { name: 'Another story' }).tap(); await expect(story.locator('h3')).not.toHaveText(first)
  await extra.getByRole('link', { name: /Duha/ }).tap(); await expect(page).toHaveURL(/extra#duha$/); await expect(page.locator('#duha')).toContainText('every bone'); await expect(page.locator('#duha').getByRole('checkbox')).toBeChecked()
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
test('language: duas, hadith, stories and verses come in Bangla, and still do offline', async ({ page, context }) => {
  await seed(page, { lang: 'bn', district: 47 }); await page.goto('/duas/mosque'); await ready(page); const duas = page.locator('.dua'), note = page.getByText('নির্ভরযোগ্য বাংলা অনুবাদ এখনো')
  await expect(duas.first()).toContainText('মসজিদে ঢোকার সময়'.normalize('NFC')); await expect(note).toHaveCount(1); await expect(page.locator('.dua [lang=en]')).toHaveCount(1)
  await page.goto('/learn/stories/funeral'); await expect(note).toBeVisible(); await expect(page.getByRole('link', { name: 'সহিহ বুখারি ১৩১২' })).toBeVisible()
  await page.goto('/learn/hadith'); await expect(page.locator('.hadith').first()).toContainText('সহিহ বুখারি ১০'); await expect(page.locator('.hadith [lang=en]')).toHaveCount(0)
  await page.goto('/surahs/114'); await expect(page.locator('.verses li').first()).toContainText('মানুষের রবের')
  await context.setOffline(true); await page.reload(); await expect(page.locator('.verses li').first()).toContainText('মানুষের রবের')
  await page.goto('/settings'); await page.getByRole('button', { name: 'English' }).tap(); await page.goto('/duas/mosque'); await expect(duas.first()).toContainText('Entering the mosque'); await expect(note).toHaveCount(0)
})
test('language: the voice changes with the language', async ({ page }) => {
  await seed(page, { lang: 'bn' }); const heard = async () => { const [r] = await Promise.all([page.waitForRequest(/\/audio\/\w+\.mp3/), page.locator('.actions .btn, .actions button').first().tap()]); await expect(page.locator('.player')).toBeVisible(); return new URL(r.url()).pathname }
  await page.goto('/learn/stories/shepherd'); await page.locator('.actions').waitFor(); const bn = await heard(); await expect(page.locator('.player small')).toHaveText('কম্পিউটারের কণ্ঠ'.normalize('NFC'))
  await page.goto('/settings'); await page.getByRole('button', { name: 'English' }).tap(); await page.goto('/learn/stories/shepherd'); expect(await heard()).not.toBe(bn)
})
test('Bangla: every hadith fits a small screen', async ({ page }) => {
  await seed(page, { lang: 'bn', district: 47 }); await page.setViewportSize({ width: 320, height: 640 }); await page.goto('/learn/hadith'); const all = page.locator('.hadith'); await all.first().waitFor()
  await expect.poll(async () => { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); return all.count() }, { intervals: [150], timeout: 20_000 }).toBe(101); expect(await cut(page)).toEqual([])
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
test.describe('reciting', () => {
  test.use({ serviceWorkers: 'block' })
  test('surah: the word that is read is marked in the Arabic and in the pronunciation', async ({ page }) => {
    // eight seconds of silence in place of each verse, so the times come from our own data
    const wav = Buffer.alloc(44 + 64_000, 128); wav.write('RIFF', 0); wav.writeUInt32LE(36 + 64_000, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(64_000, 40)
    await page.route('https://everyayah.com/**', (r) => r.fulfill({ body: wav, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' } }))
    await seed(page, { lang: 'en' }); await page.goto('/surahs/36'); await page.getByRole('button', { name: 'Listen from verse 2', exact: true }).tap()
    const live = page.locator('.verses li[data-live]'), seen = new Map<string, string>(); await expect(live.locator('.ar [data-word=now]')).toBeVisible()
    for (let i = 0; i < 60 && seen.size < 2; i++) { const pair = await live.evaluate((li) => [li.querySelector('.ar [data-word=now]')?.textContent, li.querySelector('.latin [data-word=now]')?.textContent]); if (pair[0]) seen.set(pair[0], pair[1]!); await page.waitForTimeout(80) }
    expect([...seen]).toEqual([['وَٱلۡقُرۡءَانِ', 'Waalqurani'], ['ٱلۡحَكِيمِ', 'alhakeemi']]); await expect(live.locator('.latin [data-word=read]')).toHaveText('Waalqurani')
  })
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
  await page.getByRole('group', { name: 'Minutes before the end' }).getByRole('button', { name: '30 min' }).tap(); await expect.poll(() => sent.length).toBe(2); expect(sent[1][1].prefs.left).toBe(30)
  const cdp = await context.newCDPSession(page); let id = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { id = e.registrations[0]?.registrationId ?? id }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => id).not.toBe('')
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(page.url()).origin, registrationId: id, data: JSON.stringify({ title: 'Asr time has started', body: 'Until 5:28 pm.', url: '/prayer', tag: 'asr-start' }) })
  await expect.poll(() => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.data.url]))).toEqual([['Asr time has started', '/prayer']])
})

test('Ramadan: counts down, marks days, and adds a missed fast only when asked', async ({ page }) => {
  await page.clock.setFixedTime(at('14:00', '2027-02-13')); await seed(page, { lang: 'en', district: 47 }); await page.goto('/')
  await expect(page.getByRole('region', { name: 'Ramadan' })).toContainText('Ramadan, day 5 of 30'); await expect(page.getByRole('checkbox', { name: 'Taraweeh done' })).toBeVisible()
  await page.getByRole('link', { name: 'My Ramadan' }).tap(); await page.getByRole('button', { name: /^Day 5,/ }).tap(); await page.getByRole('button', { name: 'Fasted', exact: true }).tap(); await expect(page.getByRole('button', { name: /^Day 5,.*, fasted$/ })).toBeVisible()
  await page.getByRole('button', { name: /^Day 4,/ }).tap(); await page.getByRole('button', { name: 'Not fasting' }).tap(); expect((await saved(page)).owed).toEqual({})
  await page.getByRole('switch', { name: /Add it to the fasts/ }).check({ force: true }); await page.getByRole('button', { name: 'Close' }).tap(); await page.getByRole('button', { name: /^Day 6,/ }).tap(); await expect(page.getByText('You can mark this day when it comes.')).toBeVisible()
  const s = await saved(page); expect(s.fasts).toEqual({ '2027-02-13': 'yes', '2027-02-12': 'owed' }); expect(s.owed.fasts.left).toBe(1)
})
test('Ramadan: the iftar dua comes near iftar, and all of it is gone on Eid', async ({ page }) => {
  await seed(page, { lang: 'en', district: 47 }); await page.clock.setFixedTime(at('17:40', '2027-02-13')); await page.goto('/'); await expect(page.getByRole('heading', { name: 'When you have broken your fast' })).toBeVisible()
  await page.clock.setFixedTime(at('10:00', '2027-03-11')); await page.reload(); await expect(page.getByRole('link', { name: '1 Shawwal 1448' })).toBeVisible(); await expect(page.getByRole('region', { name: 'Ramadan' })).toHaveCount(0); await expect(page.getByRole('checkbox', { name: 'Taraweeh done' })).toHaveCount(0)
  await page.getByRole('link', { name: '1 Shawwal 1448' }).tap(); await expect(page.getByText('Fasting is not allowed today.')).toBeVisible()
})
test('moon: the answer on the 29th starts Ramadan a day earlier, and can be undone', async ({ page }) => {
  await seed(page, { lang: 'en', district: 47 }); await page.clock.setFixedTime(at('17:00', '2027-02-07')); await page.goto('/'); await page.locator('#more').waitFor(); await expect(page.getByRole('button', { name: 'Yes, it was seen' })).toHaveCount(0)
  await page.clock.setFixedTime(at('19:30', '2027-02-07')); await page.reload(); await page.getByRole('button', { name: 'Yes, it was seen' }).tap(); await expect(page.getByText('Ramadan, day 1 of')).toBeVisible(); await expect(page.getByText('Was the new moon seen?')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).tap(); await expect(page.getByText('Was the new moon seen?')).toBeVisible(); expect((await saved(page)).moon).toEqual({})
})
test('fasts: the date can be moved by one day', async ({ page }) => {
  await seed(page, { lang: 'en', district: 47 }); await page.clock.setFixedTime(at('10:00')); await page.goto('/fasts'); await expect(page.locator('.date-text')).toHaveText(/^29\sRajab\s1448$/)
  await page.getByText('Is the date different').tap(); await page.getByRole('button', { name: 'One day back' }).tap(); await expect(page.locator('.date-text')).toHaveText(/^28\sRajab\s1448$/); await page.reload(); await expect(page.locator('.date-text')).toHaveText(/^28\sRajab\s1448$/)
})
test('missed prayers: type a number, make one up, undo', async ({ page }) => {
  await seed(page, { lang: 'en' }); await page.goto('/missed'); const box = page.getByLabel('Fajr: how many are left'); await box.fill('১২'); await box.press('Enter'); await expect(box).toHaveValue('12')
  await page.getByRole('button', { name: 'Fajr: I made one up' }).tap(); await expect(box).toHaveValue('11'); await page.reload(); await expect(box).toHaveValue('11'); expect((await saved(page)).owed).toEqual({ fajr: { left: 11, made: 1 } })
  await page.getByRole('button', { name: 'Fajr: I made one up' }).tap(); await page.getByRole('button', { name: 'Undo' }).tap(); await expect(box).toHaveValue('11'); await expect(page.getByRole('button', { name: 'Asr: I made one up' })).toBeDisabled()
})
test('my duas: a heart keeps a dua, and takes it out again', async ({ page }) => {
  await seed(page, { lang: 'en' }); await page.goto('/duas/mine'); await expect(page.getByText('Nothing here yet.')).toBeVisible(); await page.goto('/duas/fasting'); const heart = page.getByRole('button', { name: 'Breaking your fast in My duas' })
  await heart.tap(); await expect(heart).toHaveAttribute('aria-pressed', 'true'); await page.goto('/duas'); await page.getByRole('link', { name: /My duas/ }).tap(); await expect(page.locator('.dua')).toHaveCount(1); await heart.tap(); await expect(page.locator('.dua')).toHaveCount(0)
})
test('quiz: the same questions after a reload, a score at the end, and a wrong dua comes back', async ({ page }) => {
  await seed(page, { lang: 'en', since: '2026-12-01' }); await page.clock.setFixedTime(at('10:00')); await page.goto('/learn/quiz'); let duas: string[] = []
  for (let i = 0; i < 7; i++) {
    await expect(page.getByText(`Question ${i + 1} of 7`)).toBeVisible(); const options = page.locator('.quiz li button'), first = await options.allInnerTexts(); await options.first().tap(); await expect(page.locator('[data-right]')).toHaveCount(1)
    const s = await saved(page), a = s.quiz.asks[i]; if (a.kind === 'dua' && s.quiz.picks[i] !== a.id) duas.push(a.id); expect(first).toHaveLength(3)
    if (i === 2) { await page.reload(); expect((await saved(page)).quiz.asks).toEqual(s.quiz.asks) } else await page.getByRole('button', { name: /Next question|See how I did/ }).tap()
  }
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible(); const s = await saved(page), right = s.quiz.asks.filter((a: any, i: number) => s.quiz.picks[i] === a.id).length
  await expect(page.locator('.quiz-score b')).toHaveText(String(right)); expect(s.days['2027-01-08'].done).toContain('quiz'); expect(Object.keys(s.lessons).sort()).toEqual(duas.sort()); for (const d of duas) expect(s.lessons[d].due).toBe('2027-01-09')
})
test('zakat: works out the amount, asks for a price, keeps the date', async ({ page }) => {
  await seed(page, { lang: 'en' }); await page.clock.setFixedTime(at('10:00')); await page.goto('/zakat'); const sum = page.locator('.zakat-sum'); await page.getByLabel('Money, in taka').fill('1,05,000'); await expect(sum).toContainText('price of 1 bhori of silver first')
  await page.getByLabel('Price of 1 bhori of silver today').fill('2000'); await expect(page.locator('.zakat-due')).toHaveText(/^Tk\s2,625$/); await page.getByLabel('Money, in taka').fill('104999'); await expect(sum).toContainText('no zakat is due now')
  await page.locator('.date-pick select').first().selectOption('1'); await page.locator('.date-pick select').last().selectOption({ label: 'Ramadan' }); await expect(page.getByText(/Next time: Tuesday 9\sFebruary, in 32 days/)).toBeVisible()
})
test('move: a saved file brings everything back on a new phone, a wrong file changes nothing', async ({ page, browser }) => {
  await seed(page, { lang: 'en', district: 47, favs: ['fast-open'], names: [1, 2], owed: { fajr: { left: 9, made: 0 } } }); await page.goto('/settings')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save my data' }).tap()]); expect(file.suggestedFilename()).toMatch(/^noor-\d{4}-\d\d-\d\d\.json$/); const path = await file.path()
  const other = await browser.newContext({ baseURL: 'http://localhost:4173', hasTouch: true }), p = await other.newPage(); await seed(p, { lang: 'en', names: [5] }); await p.goto('/settings'); const input = p.locator('input[type=file]')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await expect(p.getByRole('alert')).toContainText('Nothing was changed'); expect((await saved(p)).names).toEqual([5])
  await input.setInputFiles(path); await expect(p.locator('.inside')).toContainText('Left to make up9'); expect((await saved(p)).names).toEqual([5]); await p.getByRole('button', { name: 'Replace' }).tap(); await expect(p.getByText('Your data is back.')).toBeVisible()
  expect(await saved(p)).toMatchObject({ names: [1, 2], district: 47, favs: ['fast-open'], owed: { fajr: { left: 9 } } }); await p.getByRole('button', { name: 'Undo' }).tap(); expect((await saved(p)).names).toEqual([5]); await other.close()
})

const PAGES = ['/', '/tasbeeh', '/duas', '/duas/evening', '/surahs', '/surahs/93', '/learn', '/learn/dua/guide-knowledge', '/learn/names', '/learn/stories', '/learn/stories/uhudwounds', '/learn/hadith', '/prayer', '/settings', '/nothing', '/ramadan', '/fasts', '/missed', '/zakat', '/learn/quiz', '/duas/mine', '/extra', '/extra#tawbah', '/learn/prophets', '/learn/prophets/yunus', '/duas/forgiveness']
// These only look at the page, so they skip the offline worker and run faster
test.describe('look', () => {
test.use({ serviceWorkers: 'block' })
for (const path of PAGES) for (const [theme, lang] of [['light', 'en'], ['dark', 'en'], ['light', 'bn']]) test(`page ${path} is easy to read and use, ${theme}, ${lang}`, async ({ page }) => {
  await seed(page, { theme, lang, district: 47 }); await page.setViewportSize({ width: 320, height: 640 }); const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message))
  await page.goto(path); await page.locator('h1').first().waitFor(); await page.waitForTimeout(350)
  bad.push(...await cut(page))
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  for (const v of r.violations) bad.push(`${v.id} (${v.nodes.length}) ${v.nodes[0].target} ${v.nodes[0].any[0]?.message ?? ''}`)
  expect(bad).toEqual([])
})
for (const [theme, lang] of [['light', 'en'], ['dark', 'bn']]) test(`Ramadan, the moon question, Eid and an open day are easy to read, ${theme}, ${lang}`, async ({ page }) => {
  await seed(page, { theme, lang, district: 47, fasts: { '2027-02-09': 'yes', '2027-02-10': 'owed' } }); await page.setViewportSize({ width: 320, height: 640 }); const bad: string[] = []
  for (const [path, time, day, tap] of [['/', '17:40', '2027-02-13'], ['/', '19:30', '2027-02-07'], ['/ramadan', '20:00', '2027-03-03'], ['/fasts', '10:00', '2027-03-11'], ['/ramadan', '14:00', '2027-02-13', '.days30 li:nth-child(2) button']]) {
    await page.clock.setFixedTime(at(time!, day)); await page.goto(path!); await page.locator('h1').first().waitFor(); if (tap) await page.locator(tap).tap(); await page.waitForTimeout(350)
    bad.push(...(await cut(page)).map((x) => `${path} ${day} ${x}`))
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); for (const v of r.violations) bad.push(`${path} ${day} ${v.id} ${v.nodes[0].target} ${v.nodes[0].any[0]?.message ?? ''}`)
  }
  expect(bad).toEqual([])
})
for (const [time, sky] of [['05:40', 'fajr'], ['09:00', 'morning'], ['13:00', 'dhuhr'], ['16:30', 'asr'], ['17:45', 'maghrib'], ['21:00', 'isha']]) test(`the ${sky} sky has readable text`, async ({ page }) => {
  await page.clock.setFixedTime(at(time)); await page.goto('/'); await expect(page.locator('.sky')).toHaveAttribute('data-sky', sky)
  const r = await new AxeBuilder({ page }).include('.sky').withRules(['color-contrast']).analyze(); expect(r.violations.flatMap((v) => v.nodes.map((n) => `${n.target} ${n.any[0]?.message}`))).toEqual([])
})
})
