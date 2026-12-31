// Plays each level many times without a move limit, then sets the limit that gives the planned difficulty.
import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { Game } from '../src/engine'
import { LEVELS } from '../src/levels'
import { choose } from './bot'
const GAMES = Number(process.env.GAMES ?? 400)
/** planned share of first tries lost, the same curve as the plan */
export const target = (l: number) => Math.max(4, 4 + 40 * ((l - 1) / 99) ** 0.8 + (l % 10 === 0 ? 16 : l % 5 === 0 ? 8 : l % 5 === 1 && l > 1 ? -6 : 0)) / 100
function sim(l: number) {
  const need: number[] = []
  for (let n = 0; n < GAMES; n++) {
    const g = new Game(LEVELS[l], 300, n * 7919 + l), rnd = mul(n * 31 + l)
    while (g.state === 'play') g.swap(...choose(g, rnd))
    need.push(g.state === 'won' ? 300 - g.leftover : 300)
  }
  return need.sort((a, b) => a - b)
}
function mul(a: number) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
if (isMainThread) {
  const todo = LEVELS.map((_, i) => i), out: number[][] = []
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, availableParallelism() - 1)) }, async () => {
    for (let l; (l = todo.shift()) !== undefined;) out[l] = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: l, execArgv: process.execArgv }); w.once('message', ok); w.once('error', no) })
  }))
  const table = out.map((need, i) => {
    const q = (f: number) => need[Math.min(need.length - 1, Math.floor(f * need.length))]
    const moves = q(1 - target(i + 1)), s2 = Math.max(1, moves - q(0.6)), s3 = Math.max(s2 + 2, moves - q(0.25))
    const lost = need.filter(n => n > moves).length / need.length
    console.log(`${String(i + 1).padStart(2)} ${LEVELS[i].name.padEnd(18)} moves ${moves}  typical ${q(0.5)}  lost ${(lost * 100).toFixed(1)}% (plan ${(target(i + 1) * 100).toFixed(1)}%)  2* ${s2} 3* ${s3}`)
    return [moves, s2, s3]
  })
  writeFileSync(new URL('../src/tuning.json', import.meta.url), JSON.stringify(table).replaceAll('],', '],\n') + '\n')
} else parentPort!.postMessage(sim(workerData as number))
