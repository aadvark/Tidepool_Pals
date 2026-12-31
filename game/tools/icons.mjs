// Draws the Android launcher icons from the game art. Needs Playwright.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const art = readFileSync('src/art.svg', 'utf8'), R = 'android/app/src/main/res/', b = await chromium.launch(), p = await b.newPage()
// Pip's face only: it stays readable at small sizes
const face = (x, w) => `<svg x="${x}" y="${x}" width="${w}" height="${w}" viewBox="42 0 156 156"><g transform="translate(0 4)" clip-path="url(#head)"><use href="#pip" width="240" height="210"/></g></svg>`
const bg = '<rect width="108" height="108" fill="url(#sky)"/>'
async function draw(file, px, body) {
  await p.setViewportSize({ width: px, height: px })
  await p.setContent(`<style>*{margin:0}svg{display:block}</style><svg width="${px}" height="${px}" viewBox="0 0 108 108"><defs>${art}<clipPath id="head"><circle cx="66" cy="42" r="17"/><circle cx="174" cy="42" r="17"/><path d="M46 80c0-44 34-66 74-66s74 22 74 66-32 62-74 62-74-18-74-62Z"/></clipPath><clipPath id="r"><rect x="4" y="4" width="100" height="100" rx="24"/></clipPath><clipPath id="c"><circle cx="54" cy="54" r="50"/></clipPath></defs>${body}</svg>`)
  await p.screenshot({ path: file, omitBackground: true })
}
for (const [d, s] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await draw(`${R}mipmap-${d}/ic_launcher_foreground.png`, 108 * s, face(25, 58))
  await draw(`${R}mipmap-${d}/ic_launcher.png`, 48 * s, `<g clip-path="url(#r)">${bg}${face(14, 80)}</g>`)
  await draw(`${R}mipmap-${d}/ic_launcher_round.png`, 48 * s, `<g clip-path="url(#c)">${bg}${face(19, 70)}</g>`)
}
await draw('public/icons/192.png', 192, bg + face(18, 72)); await draw('public/icons/512.png', 512, bg + face(18, 72))
await b.close()
