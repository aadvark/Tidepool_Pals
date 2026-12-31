// Plays the real game in a browser. usage: node tools/play.mjs <first> <last> <shots dir>
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PW ?? 'playwright')
const [A, B, dir] = [+process.argv[2], +process.argv[3], process.argv[4]]
const srv = await preview({ build: { outDir: 'dist-test' }, preview: { port: 4200 + A } }), url = srv.resolvedUrls.local[0]
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true })
p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()))
await p.addInitScript(n => { if (!localStorage['tidepool-pals']) localStorage['tidepool-pals'] = JSON.stringify({ v: 1, stars: Array(n).fill(2), best: [], sound: true, music: true, buzz: true }) }, A - 1)
await p.goto(url); await p.waitForTimeout(300); if (dir) await p.screenshot({ path: `${dir}/home.png` })
await p.evaluate(() => { __tp.board.speed = 14 })
const get = () => p.evaluate(() => __tp.get())
await p.click('[data-a=play]', { force: true })
for (let l = A; l <= B; l++) {
  if (dir) { await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/card${l}.png` }) }
  let tries = 0, mid = false
  for (;;) {
    tries++; await p.click('[data-a=start]', { force: true })
    for (;;) {
      await p.waitForFunction(() => !__tp.get().busy || !document.querySelector('#modal').hidden, null, { timeout: 20000 })
      const s = await get(); if (s.state !== 'play') { await p.waitForSelector('#modal .big'); break }
      if (dir && !mid) { mid = true; await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/lv${l}.png` }) }
      // useful swaps first, so the run finishes quickly
      const m = s.taught ?? await p.evaluate(() => { const g = __tp.game(); let best, top = -1; for (const [a, b] of g.legal()) { let v = 0; const x = g.grid[a], y = g.grid[b]; if (x.p && y.p || x.p == 'r' || y.p == 'r') v = 30; else { g.flip(a, b); const c = g.runs().flatMap(r => r.cells); v = c.reduce((n, i) => n + 1 + (g.goals[g.grid[i].k] > 0 ? 3 : 0) + (g.sand[i] ? 4 : 0) + (g.grid[i].p ? 6 : 0) + g.around(i).reduce((q, j) => q + (g.clam[j] || g.foam[j] ? 5 : g.kelp[j] ? 3 : 0), 0) + (g.kelp[i] ? 4 : 0), 0) + (c.length > 3 ? 10 : 0); g.flip(a, b) } if (v > top) { top = v; best = [a, b] } } return best })
      const bx = await p.locator('#frame canvas').boundingBox(), c = bx.width / s.cols, at = i => [bx.x + (i % s.cols + .5) * c, bx.y + (Math.floor(i / s.cols) + .5) * c]
      if (tries % 2) { await p.mouse.move(...at(m[0])); await p.mouse.down(); await p.mouse.move(...at(m[1]), { steps: 2 }); await p.mouse.up() } else { await p.mouse.click(...at(m[0])); await p.mouse.click(...at(m[1])) }
      const n = await get(); if (n.state === 'play' && n.moves !== s.moves - 1) errs.push(`level ${l}: swap ignored ${m}`)
    }
    const end = await get(); if (dir) await p.waitForTimeout(900), await p.screenshot({ path: `${dir}/${end.state}.png` })
    if (end.state === 'won') break
    if (tries > 25) { errs.push(`level ${l} not beaten`); break }
  }
  console.log(`level ${l} beaten, tries: ${tries}`)
  if (l < B) { if (l % 20) await p.click('[data-a=next]', { force: true }); else { await p.click('[data-a=nextworld]', { force: true }); await p.waitForTimeout(200); await p.click(`[data-level="${l}"]`, { force: true }) } }
}
await p.click('#modal [data-a=tomap], #modal [data-a=nextworld]', { force: true }); await p.waitForTimeout(300); if (dir) await p.screenshot({ path: `${dir}/map.png` })
console.log('stars', await p.textContent('#total'), 'errors', errs); await b.close(); await srv.close(); process.exit(errs.length ? 1 : 0)
