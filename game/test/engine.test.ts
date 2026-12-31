import { describe, expect, it } from 'vitest'
import { Game, type Level, type Power, type Step } from '../src/engine'
import { LEVELS, TUNING } from '../src/levels'
import { choose } from '../tools/bot'
const blank = (setup: Level['setup'], teach: Level['teach'], goals: Level['goals'] = { 0: 99 }): Level => ({ name: 't', map: Array(8).fill('.......'), pals: [0, 1, 2, 3, 4], goals, setup, teach })
const clears = (s: Step[]) => s.filter(x => x.t === 'clear')
const play = (l: Level, seed = 1) => { const g = new Game(l, 30, seed); return { g, s: g.swap(...g.teachMove()!) } }
const made = (l: Level) => clears(play(l).s)[0].made.map(m => m.p)

describe('matching', () => {
  it('a swap that matches nothing costs no move', () => {
    const g = new Game(LEVELS[1], 20, 3), ok = new Set(g.legal().map(String)); let tried = 0
    for (let i = 0; i < g.grid.length - 1; i++) if (g.adjacent(i, i + 1) && !ok.has(String([i, i + 1]))) { const was = JSON.stringify(g.save()); expect(g.swap(i, i + 1)[0].t).toBe('bad'); expect(JSON.stringify(g.save())).toBe(was); tried++ }
    expect(tried).toBeGreaterThan(5); expect(g.moves).toBe(20)
  })
  it('four makes a wave, L a splash, five a pearl', () => {
    expect(made(LEVELS[2])).toEqual(['v']); expect(made(LEVELS[6])).toEqual(['b']); expect(made(LEVELS[8])).toEqual(['r'])
  })
  it('sand is dug by matches on top and counted from the map', () => {
    const { g, s } = play(LEVELS[5]); expect(clears(s)[0].sand.length).toBe(3); expect(g.goals.sand).toBeLessThanOrEqual(6)
  })
})
describe('power pals', () => {
  const pair = (p: Power, q: Power) => clears(play(blank([[4, 3, 0, p], [4, 4, 1, q]], [[4, 3], [4, 4]])).s)[0].gone.map(x => x.i)
  it('wave + wave clears a row and a column', () => expect(pair('h', 'h').length).toBe(14))
  it('wave + splash clears three rows and three columns', () => expect(pair('h', 'b').length).toBe(3 * 7 + 3 * 5))
  it('splash + splash clears five by five', () => expect(pair('b', 'b').length).toBe(25))
  it('pearl + pearl clears the board', () => expect(pair('r', 'r').length).toBe(56))
  it('pearl + pal clears every pal of that kind', () => {
    const g = new Game(blank([[4, 3, 0, 'r'], [4, 4, 1]], [[4, 3], [4, 4]]), 30, 5), n = g.grid.filter(p => p!.k === 1).length
    expect(clears(g.swap(...g.teachMove()!))[0].gone.length).toBe(n + 1)
  })
})
describe('obstacles', () => {
  const one = (map: string[], fixed: Level['setup'], extra: Partial<Level> = {}) => { const l = { ...blank(fixed, [[3, 3], [4, 3]]), map, ...extra }; return play(l, 4) }
  const row = (r: string, i: number) => Array(8).fill('.......').map((x, j) => (j === i ? r : x)), three: Level['setup'] = [[4, 2, 0], [4, 3, 1], [4, 4, 0], [3, 3, 0]]
  it('kelp holds a pal: the match frees it but does not clear it', () => {
    const { s } = one(row('..k....', 4), three), c = clears(s)[0]; expect(c.kelp).toEqual([30]); expect(c.gone.some(x => x.i === 30)).toBe(false); expect(c.gone.length).toBeGreaterThan(1)
    const g = new Game({ ...blank([], undefined), map: row('kkkkkkk', 4) }, 9, 2); expect(g.legal().flat().some(i => g.kelp[i])).toBe(false)
  })
  it('a clam needs two hits', () => { const { s } = one(row('..c....', 5), three); expect(clears(s)[0].clams).toEqual([37]); expect(clears(s)[0].goals.clam).toBe(1) })
  it('bubbles pop beside a match, and spread when ignored', () => {
    expect(clears(one(row('..o....', 5), three).s)[0].foam).toEqual([37])
    let spread = 0; for (let n = 0; n < 30; n++) { const { g, s } = play({ ...blank(three, [[3, 3], [4, 3]]), map: row('o......', 0) }, n), hit = clears(s).some(c => c.foam.length), sp = s.filter(x => x.t === 'spread').length; expect(sp).toBe(hit ? 0 : 1); if (sp) { spread++; expect(g.goals.bubble).toBe(2) } } expect(spread).toBeGreaterThan(15)
  })
  it('a current slides its row by one and wraps round', () => {
    const s = one(Array(8).fill('.......'), three, { currents: [[7, 1]] }).s.find(x => x.t === 'current')!; expect(s.t === 'current' && s.moves.map(m => m.to)).toEqual([50, 51, 52, 53, 54, 55, 49])
  })
  it('levels are well formed', () => LEVELS.forEach(l => { expect(l.map.join('')).toMatch(/^[.#sdkKxco]+$/); l.currents?.forEach(([r]) => expect(l.map[r]).toMatch(/^[.sd]+$/)) }))
})
describe('every level', () => {
  it.each(LEVELS.map((l, i) => [i + 1, l.name] as const))('%i %s is sound', n => {
    const l = LEVELS[n - 1]; let won = 0
    expect(l.map.every(r => r.length === l.map[0].length)).toBe(true)
    for (let seed = 0; seed < 16; seed++) {
      const g = new Game(l, TUNING[n - 1][0], seed); let left = g.moves
      expect(g.runs().length).toBe(0)
      const view = new Map(g.grid.flatMap((p, i) => (p ? [[p.id, i] as const] : []))) // replays the steps the way the screen does
      while (g.state === 'play') {
        for (const s of g.swap(...choose(g, Math.random))) {
          if (s.t === 'swap') { const e = [...view]; const a = e.find(x => x[1] === s.a)![0], b = e.find(x => x[1] === s.b)![0]; view.set(a, s.b); view.set(b, s.a) }
          if (s.t === 'clear') s.gone.forEach(x => { expect(view.get(x.id)).toBe(x.i); view.delete(x.id) })
          if (s.t === 'fall') { s.moves.forEach(m => view.set(m.id, m.to)); s.spawn.forEach(m => view.set(m.id, m.to)) }
          if (s.t === 'spread') { expect(view.get(s.id)).toBe(s.to); view.delete(s.id) }
          if (s.t === 'current') s.moves.forEach(m => view.set(m.id, m.to))
          if (s.t === 'shuffle') s.pieces.forEach(p => view.set(p.id, p.to))
        }
        g.open.forEach((o, i) => expect(!!g.grid[i]).toBe(o && !g.clam[i] && !g.foam[i]))
        expect(g.runs().length).toBe(0); expect(g.moves).toBe(--left)
        expect([...view].sort((a, b) => a[0] - b[0])).toEqual(g.grid.flatMap((p, i) => (p ? [[p.id, i]] : [])).sort((a, b) => a[0] - b[0]))
        const n = (a: number[]) => a.filter(Boolean).length; expect(Math.max(0, g.goals.bubble ?? 0)).toBe(n(g.foam)); expect(g.goals.clam ?? 0).toBe(n(g.clam)); expect(g.goals.kelp ?? 0).toBe(g.kelp.reduce((a, b) => a + b, 0))
        if (g.state === 'play') expect(g.legal().length).toBeGreaterThan(0)
      }
      if (g.state === 'won') won++
    }
    expect(won).toBeGreaterThan(1)
  })
  it('a saved game continues identically', () => {
    const g = new Game(LEVELS[9], 30, 8); g.swap(...g.legal()[0])
    const h = new Game(LEVELS[9], 30, 0, JSON.parse(JSON.stringify(g.save()))), m = g.legal()[0]
    expect(h.swap(...m)).toEqual(g.swap(...m)); expect(h.save()).toEqual(g.save())
  })
})
