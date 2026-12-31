// Screenshots for looking at the design. node e2e/shots.mjs <out folder> <base url> name:path:width:theme:time[:full] ...
import { chromium } from '@playwright/test'
const [out, base, ...jobs] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome' }), problems = []
await Promise.all(jobs.map(async (j) => {
  const [name, path, w = '390', theme = 'light', time = '15.20', full, seed] = j.split('|')
  const ctx = await b.newContext({ viewport: { width: +w, height: +w > 700 ? 900 : 844 }, deviceScaleFactor: +w > 700 ? 1 : 2, hasTouch: true, serviceWorkers: 'block' })
  await ctx.addInitScript(([t, s]) => { if (!localStorage.getItem('islamic-app')) localStorage.setItem('islamic-app', JSON.stringify({ v: 1, theme: t, district: 47, tipOff: true, ...JSON.parse(s || '{}') })) }, [theme, seed])
  const p = await ctx.newPage(); p.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`)); p.on('pageerror', (e) => problems.push(`${name}: ${e.message}`))
  await p.clock.setFixedTime(new Date(`${time.includes('T') ? time.replace('.', ':') : '2027-01-08T' + time.replace('.', ':')}:00+06:00`))
  await p.goto(base + path); await p.waitForSelector('h1'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700)
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) problems.push(`${name}: ${wide}px too wide`)
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full === 'full' }); await ctx.close()
}))
await b.close(); console.log(problems.length ? problems.join('\n') : 'no errors')
