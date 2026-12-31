// Writes shared/hijri-table.ts: when each Islamic month starts in the Saudi (Umm al-Qura) calendar.
// Bangladesh usually starts one day later; shared/hijri.ts adds that day. Run: node scripts/make_hijri.mjs
import { writeFileSync } from 'node:fs'
const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
const DAY = 86_400_000, starts = []
for (let d = Date.UTC(2026, 9, 1); d < Date.UTC(2045, 0, 1); d += DAY) {
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]))
  if (p.day === '1') starts.push({ y: +p.year, m: +p.month, d })
}
const long = starts.slice(1).map((s, i) => { const n = (s.d - starts[i].d) / DAY; if (n !== 29 && n !== 30) throw new Error(`month of ${n} days`); return n === 30 ? 1 : 0 }).join('')
const [a] = starts
writeFileSync('shared/hijri-table.ts', `// Made by scripts/make_hijri.mjs from the Umm al-Qura calendar. Do not edit by hand.
/** The first month in the table */
export const FROM = { y: ${a.y}, m: ${a.m}, key: '${new Date(a.d).toISOString().slice(0, 10)}' }
/** One number for each month after that: 1 = 30 days, 0 = 29 days */
export const LONG = '${long}'
`)
console.log(starts.length, 'months from', a.y, a.m)
