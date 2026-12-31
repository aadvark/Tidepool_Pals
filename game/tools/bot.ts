import type { Game, GoalKey } from '../src/engine'
/** A casual player: notices about 60% of the possible swaps and takes the most useful looking one. */
export function choose(g: Game, rnd: () => number, sees = 0.6): [number, number] {
  const teach = g.teachMove(); if (teach) return teach
  const all = g.legal(); let seen = all.filter(() => rnd() < sees); if (!seen.length) seen = [all[Math.floor(rnd() * all.length)]]
  let best = seen[0], top = -1
  for (const [a, b] of seen) {
    const p = g.grid[a]!, q = g.grid[b]!; let v = rnd() * 2
    if (p.p === 'r' || q.p === 'r' || (p.p && q.p)) v += 24
    else {
      g.flip(a, b)
      for (const r of g.runs()) {
        const n = r.cells.length; v += n === 4 ? (g.goals.wave ? 20 : 6) : n > 4 ? 16 : 0
        for (const i of r.cells) { const x = g.grid[i]!; v += 1 + (g.goals[String(x.k) as GoalKey]! > 0 ? 3 : 0) + (g.sand[i] ? 4 : 0) + (x.p ? 6 : 0) + (g.kelp[i] ? 4 : 0) }
        const beside = new Set(r.cells.flatMap(i => g.around(i))); for (const i of beside) v += g.clam[i] || g.foam[i] ? 5 : g.kelp[i] ? 3 : 0
      }
      if (g.goals.splash) { const s = g.runs().flatMap(r => r.cells); if (new Set(s).size < s.length) v += 20 }
      g.flip(a, b)
    }
    if (v > top) { top = v; best = [a, b] }
  }
  return best
}
