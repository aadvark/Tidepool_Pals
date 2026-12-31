// One-off helper: resizes the "collect" goals of levels 21+ so a typical win takes the planned number of moves.
import { readFileSync, writeFileSync } from 'node:fs'
import { Game } from '../src/engine'
import { LEVELS } from '../src/levels'
import { choose } from './bot'
const file = new URL('../src/levels-more.ts', import.meta.url), src = readFileSync(file, 'utf8'), a = src.indexOf('`') + 1, b = src.indexOf('`', a), lines = src.slice(a, b).split('\n')
const plan = (l: number) => 13 + (l % 10 === 0 ? 6 : l % 5 === 0 ? 4 : l % 5 === 1 ? 0 : 2)
const typical = (l: number) => { const n = Array.from({ length: 50 }, (_, s) => { const g = new Game(LEVELS[l - 1], 200, s * 97 + l); while (g.state === 'play') g.swap(...choose(g, Math.random)); return g.state === 'won' ? 200 - g.leftover : 200 }); return n.sort((x, y) => x - y)[25] }
lines.forEach((line, i) => {
  const l = i + 21, L = LEVELS[l - 1], want = plan(l), keys = () => Object.keys(L.goals).filter(k => /^\d$/.test(k)) as '0'[]
  let t = typical(l)
  if (!keys().length && t < want - 2) { L.goals[String(L.pals[l % L.pals.length]) as '0'] = 20; t = typical(l) }
  for (let n = 0; n < 5 && keys().length && Math.abs(t - want) > 1; n++) { for (const k of keys()) L.goals[k] = Math.max(12, Math.min(90, Math.round((L.goals[k]! * Math.min(1.8, Math.max(0.6, want / t))) / 2) * 2)); t = typical(l) }
  const f = line.split('|'); f[3] = Object.entries(L.goals).map(([k, v]) => `${k}:${v}`).join(' '); lines[i] = f.join('|')
})
writeFileSync(file, src.slice(0, a) + lines.join('\n') + src.slice(b))
