// Makes the PNG icons from public/icons/icon.svg
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const svg = readFileSync('public/icons/icon.svg', 'utf8'), square = svg.replace('rx="112"', 'rx="0"')
// Android shows the badge as a flat white shape, so it is only an outline: a sun over water
const badge = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="#fff"><path d="M20 54a28 28 0 0 1 56 0Z"/><rect x="8" y="60" width="80" height="7" rx="3.500"/><rect x="22" y="74" width="52" height="7" rx="3.500"/></svg>'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
for (const [name, size, src] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['maskable-512', 512, square], ['apple-180', 180, square], ['badge-96', 96, badge]]) {
  await p.setViewportSize({ width: size, height: size })
  await p.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${src}`)
  await p.screenshot({ path: `public/icons/${name}.png`, omitBackground: true })
}
await b.close()
