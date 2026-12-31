// Rules only: no graphics, timers or browser APIs. Every change is returned as a list of steps to animate.
export type Power = '' | 'h' | 'v' | 'b' | 'r' // wave (row / column), splash, rainbow pearl
export interface Piece { id: number; k: number; p: Power }
export type GoalKey = '0' | '1' | '2' | '3' | '4' | '5' | 'sand' | 'wave' | 'splash' | 'pearl' | 'kelp' | 'clam' | 'bubble'
export type Goals = Partial<Record<GoalKey, number>>
export interface Level {
  name: string
  /** '.' cell, '#' gap, 's' sand, 'd' double sand, 'k' kelp, 'K' double kelp, 'x' kelp on sand, 'c' clam, 'o' bubble */
  map: string[]
  pals: number[]
  goals: Goals // obstacles are counted from the map
  /** rows that slide one place after every move: [row, 1 right or -1 left] */
  currents?: [number, 1 | -1][]
  tip?: string
  /** pieces fixed at the start: row, column, pal, power */
  setup?: [number, number, number, Power?][]
  /** the only swap allowed on the first move, shown by Pip's paw */
  teach?: [[number, number], [number, number]]
}
export type Step =
  | { t: 'swap' | 'bad'; a: number; b: number }
  | { t: 'clear'; gone: { id: number; i: number; k: number }[]; made: { id: number; i: number; p: Power }[]; sand: number[]; kelp: number[]; clams: number[]; foam: number[]; blasts: { p: Power; i: number; size: number }[]; pts: number; combo: number; goals: Goals; score: number }
  | { t: 'fall'; moves: { id: number; to: number }[]; spawn: { id: number; k: number; to: number; from: number }[] }
  | { t: 'shuffle'; pieces: { id: number; k: number; p: Power; to: number }[] }
  | { t: 'spread'; from: number; to: number; id: number; goals: Goals }
  | { t: 'current'; moves: { id: number; to: number; wrap: 0 | 1 | -1 }[] }
  | { t: 'charge'; made: { id: number; i: number; p: Power }[]; score: number }
export interface Saved { grid: (Piece | null)[]; sand: number[]; kelp?: number[]; clam?: number[]; foam?: number[]; goals: Goals; moves: number; score: number; rng: number; id: number; taught: boolean }

export class Game {
  readonly cols: number; readonly rows: number; readonly open: boolean[]
  grid: (Piece | null)[] = []; sand: number[]; goals: Goals
  /** layers of kelp holding a pal, hits left on a clam, bubbles. None of these cells move. */
  kelp: number[]; clam: number[]; foam: number[]
  moves: number; score = 0; leftover = 0
  state: 'play' | 'won' | 'lost' = 'play'
  taught: boolean
  private rng: number; private id = 1; private popped = false

  constructor(readonly level: Level, moves: number, seed: number, saved?: Saved) {
    this.cols = level.map[0].length; this.rows = level.map.length
    const flat = level.map.join('')
    this.open = [...flat].map(c => c !== '#')
    this.sand = [...flat].map(c => (c === 's' || c === 'x' ? 1 : c === 'd' ? 2 : 0))
    this.kelp = [...flat].map(c => (c === 'k' || c === 'x' ? 1 : c === 'K' ? 2 : 0))
    this.clam = [...flat].map(c => (c === 'c' ? 2 : 0))
    this.foam = [...flat].map(c => (c === 'o' ? 1 : 0))
    this.goals = { ...level.goals }
    const total = this.sand.reduce((a, b) => a + b, 0)
    if (total) this.goals.sand = total
    const kelp = this.kelp.reduce((a, b) => a + b, 0), clams = this.clam.filter(Boolean).length, foam = this.foam.filter(Boolean).length
    if (kelp) this.goals.kelp = kelp
    if (clams) this.goals.clam = clams
    if (foam) this.goals.bubble = foam
    this.moves = moves; this.rng = seed >>> 0; this.taught = !level.teach
    if (saved) {
      const s = structuredClone(saved)
      this.grid = s.grid; this.sand = s.sand; this.goals = s.goals; this.moves = s.moves
      this.score = s.score; this.rng = s.rng; this.id = s.id; this.taught = s.taught
      this.kelp = s.kelp ?? this.kelp; this.clam = s.clam ?? this.clam; this.foam = s.foam ?? this.foam
    } else this.deal()
  }
  save(): Saved {
    const { grid, sand, kelp, clam, foam, goals, moves, score, rng, id, taught } = this
    return structuredClone({ grid, sand, kelp, clam, foam, goals, moves, score, rng, id, taught })
  }

  private rand(n: number) { // mulberry32
    let t = (this.rng = (this.rng + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  private pal() { return this.level.pals[this.rand(this.level.pals.length)] }
  private make(k: number, p: Power = ''): Piece { return { id: this.id++, k: p === 'r' ? -1 : k, p } }

  private deal() {
    const fixed = new Map((this.level.setup ?? []).map(([r, c, k, p]) => [r * this.cols + c, [k, p ?? ''] as [number, Power]]))
    for (let n = 0; n < 5000; n++) {
      this.grid = this.open.map((o, i) => (o && !this.wall(i) && fixed.has(i) ? this.make(...fixed.get(i)!) : null))
      for (let i = 0; i < this.grid.length; i++) {
        if (!this.open[i] || this.wall(i) || this.grid[i]) continue
        for (let t = 0; t < 12; t++) { this.grid[i] = this.make(this.pal()); if (!this.inRun(i)) break }
      }
      if (!this.runs().length && this.legal().length) return
    }
    throw new Error('Could not deal ' + this.level.name)
  }

  private wall(i: number) { return this.clam[i] > 0 || this.foam[i] > 0 }
  private stuck(i: number) { return this.wall(i) || this.kelp[i] > 0 }
  private kind(i: number) { return this.grid[i]?.k ?? -1 }
  private inRun(i: number) {
    const C = this.cols, r = (i / C) | 0, c = i % C, k = this.kind(i)
    if (k < 0) return false
    let n = 1
    for (let x = c - 1; x >= 0 && this.kind(r * C + x) === k; x--) n++
    for (let x = c + 1; x < C && this.kind(r * C + x) === k; x++) n++
    if (n > 2) return true
    n = 1
    for (let y = r - 1; y >= 0 && this.kind(y * C + c) === k; y--) n++
    for (let y = r + 1; y < this.rows && this.kind(y * C + c) === k; y++) n++
    return n > 2
  }
  runs() {
    const out: { cells: number[]; d: 'h' | 'v' }[] = [], C = this.cols, R = this.rows
    const scan = (n: number, len: number, at: (a: number, b: number) => number, d: 'h' | 'v') => {
      for (let a = 0; a < n; a++) for (let b = 0; b < len;) {
        const k = this.kind(at(a, b)); let e = b + 1
        while (k >= 0 && e < len && this.kind(at(a, e)) === k) e++
        if (e - b > 2) out.push({ cells: Array.from({ length: e - b }, (_, j) => at(a, b + j)), d })
        b = e
      }
    }
    scan(R, C, (r, c) => r * C + c, 'h'); scan(C, R, (c, r) => r * C + c, 'v')
    return out
  }
  flip(a: number, b: number) { [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]] }
  adjacent(a: number, b: number) {
    const C = this.cols
    return Math.abs(((a / C) | 0) - ((b / C) | 0)) + Math.abs((a % C) - (b % C)) === 1
  }
  private works(a: number, b: number) {
    const p = this.grid[a], q = this.grid[b]
    if (!p || !q || this.kelp[a] || this.kelp[b]) return false
    if (p.p === 'r' || q.p === 'r' || (p.p && q.p)) return true
    this.flip(a, b); const ok = this.inRun(a) || this.inRun(b); this.flip(a, b)
    return ok
  }
  teachMove(): [number, number] | null {
    if (this.taught || !this.level.teach) return null
    const [a, b] = this.level.teach
    return [a[0] * this.cols + a[1], b[0] * this.cols + b[1]]
  }
  legal(): [number, number][] {
    const out: [number, number][] = [], C = this.cols
    for (let i = 0; i < this.grid.length; i++) {
      if (i % C < C - 1 && this.works(i, i + 1)) out.push([i, i + 1])
      if (i + C < this.grid.length && this.works(i, i + C)) out.push([i, i + C])
    }
    return out
  }

  /** Play a move. A swap that matches nothing returns a single 'bad' step and costs nothing. */
  swap(a: number, b: number): Step[] {
    if (this.state !== 'play' || !this.adjacent(a, b) || !this.grid[a] || !this.grid[b]) return []
    const teach = this.teachMove()
    if ((teach && !(teach.includes(a) && teach.includes(b))) || !this.works(a, b)) return [{ t: 'bad', a, b }]
    this.taught = true; this.popped = false
    const out: Step[] = [{ t: 'swap', a, b }]
    this.flip(a, b); this.moves--
    const p = this.grid[a]!, q = this.grid[b]!
    if (p.p === 'r' || q.p === 'r' || (p.p && q.p)) { this.combine(a, b, out); this.settle(out, [], 2) }
    else this.settle(out, [b, a], 1)
    if (!this.done()) this.tide(out)
    if (this.done()) this.finale(out)
    else if (this.moves < 1) this.state = 'lost'
    else if (!this.legal().length) this.shuffle(out)
    return out
  }

  private done() { return Object.values(this.goals).every(n => n! <= 0) }
  around(i: number) {
    const C = this.cols, c = i % C
    return [c ? i - 1 : -1, c < C - 1 ? i + 1 : -1, i - C, i + C].filter(j => j >= 0 && j < this.open.length)
  }
  /** What the water does after a move: ignored bubbles spread, then currents flow. */
  private tide(out: Step[]) {
    const flows = this.level.currents ?? [], C = this.cols
    if (!this.popped && this.foam.some(Boolean)) {
      const spots: [number, number][] = []
      this.foam.forEach((f, i) => { if (f) for (const j of this.around(i)) if (this.grid[j] && !this.grid[j]!.p && !this.kelp[j] && !flows.some(([r]) => r === ((j / C) | 0))) spots.push([i, j]) })
      if (spots.length) {
        const [from, to] = spots[this.rand(spots.length)], id = this.grid[to]!.id
        this.grid[to] = null; this.foam[to] = 1; this.goals.bubble = (this.goals.bubble ?? 0) + 1
        out.push({ t: 'spread', from, to, id, goals: { ...this.goals } })
      }
    }
    if (!flows.length) return
    const moves: { id: number; to: number; wrap: 0 | 1 | -1 }[] = []
    for (const [r, d] of flows) {
      const row = this.grid.slice(r * C, r * C + C)
      row.forEach((p, c) => { const n = (c + d + C) % C; this.grid[r * C + n] = p; moves.push({ id: p!.id, to: r * C + n, wrap: n === c + d ? 0 : d }) })
    }
    out.push({ t: 'current', moves }); this.settle(out, [], 1)
  }

  private combine(a: number, b: number, out: Step[]) {
    const C = this.cols, p = this.grid[a]!, q = this.grid[b]!, set = new Set([a, b])
    const blasts: { p: Power; i: number; size: number }[] = []
    const near = (i: number, f: (dr: number, dc: number) => boolean) => this.open.forEach((_, j) => {
      if ((this.grid[j] || this.wall(j)) && f(Math.abs(((i / C) | 0) - ((j / C) | 0)), Math.abs((i % C) - (j % C)))) set.add(j)
    })
    if (p.p === 'r' || q.p === 'r') {
      const other = p.p === 'r' ? q : p
      const both = other.p === 'r', power = other.p, k = other.k
      p.p = q.p = ''
      blasts.push({ p: 'r', i: b, size: 1 })
      this.grid.forEach((x, i) => {
        if (!x || (!both && x.k !== k)) return
        set.add(i)
        if (power && !both && !x.p && !this.kelp[i]) x.p = power === 'b' ? 'b' : this.rand(2) ? 'h' : 'v'
      })
    } else {
      const big = p.p === 'b' && q.p === 'b', mixed = !big && (p.p === 'b' || q.p === 'b')
      p.p = q.p = ''
      if (big) { near(b, (r, c) => r < 3 && c < 3); blasts.push({ p: 'b', i: b, size: 2 }) }
      else { const w = mixed ? 1 : 0; near(b, (r, c) => r <= w || c <= w); blasts.push({ p: 'h', i: b, size: 1 + 2 * w }, { p: 'v', i: b, size: 1 + 2 * w }) }
    }
    this.blast(set, new Map(), 2, out, blasts); this.fall(out)
  }

  private settle(out: Step[], swapped: number[], combo: number) {
    for (let runs; (runs = this.runs()).length; combo++) {
      const seen = new Map<number, number>(), keep = new Map<number, Power>()
      runs.forEach(r => r.cells.forEach(i => seen.set(i, (seen.get(i) ?? 0) + 1)))
      const set = new Set(seen.keys())
      const spots = runs.map(r => ({ r, cross: r.cells.find(i => seen.get(i)! > 1), spot: r.cells.find(i => swapped.includes(i)) ?? r.cells[r.cells.length >> 1] }))
      const put = (i: number, p: Power) => { if (!keep.has(i) && !this.grid[i]!.p && !this.kelp[i]) { keep.set(i, p); set.delete(i); return true } return false }
      const any = (first: number, cells: number[], p: Power) => { const i = [first, ...cells].find(j => put(j, p)); return i !== undefined }
      const used = new Set<typeof runs[0]>()
      for (const s of spots) if (s.r.cells.length > 4 && any(s.spot, s.r.cells, 'r')) { used.add(s.r); this.count('pearl') }
      for (const s of spots) if (s.cross !== undefined && !used.has(s.r) && any(s.cross, s.r.cells, 'b')) {
        this.count('splash'); for (const o of spots) if (o.r.cells.includes(s.cross)) used.add(o.r)
      }
      for (const s of spots) if (s.r.cells.length === 4 && !used.has(s.r) && any(s.spot, s.r.cells, s.r.d === 'h' ? 'v' : 'h')) this.count('wave')
      this.blast(set, keep, combo, out, [], true); this.fall(out); swapped = []
    }
  }
  private count(g: GoalKey) { if (this.goals[g]) this.goals[g]!-- }

  private blast(set: Set<number>, keep: Map<number, Power>, combo: number, out: Step[], blasts: { p: Power; i: number; size: number }[], match = false) {
    const C = this.cols, queue = [...set], hit = new Set<number>()
    // a match also works on whatever is right beside it
    if (match) for (const i of [...set, ...keep.keys()]) for (const j of this.around(i)) if (this.stuck(j)) hit.add(j)
    const add = (r: number, c: number) => {
      const i = r * C + c
      if (r >= 0 && c >= 0 && r < this.rows && c < C && (this.grid[i] || this.wall(i)) && !set.has(i) && !keep.has(i)) { set.add(i); queue.push(i) }
    }
    while (queue.length) {
      const i = queue.pop()!, r = (i / C) | 0, c = i % C, p = this.grid[i]?.p
      if (!p || this.kelp[i]) continue
      blasts.push({ p, i, size: 1 })
      if (p === 'h') for (let x = 0; x < C; x++) add(r, x)
      if (p === 'v') for (let y = 0; y < this.rows; y++) add(y, c)
      if (p === 'b') for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) add(r + y, c + x)
      if (p === 'r') { const k = this.pal(); this.grid.forEach((x, j) => { if (x?.k === k) add((j / C) | 0, j % C) }) }
    }
    const gone = [], made = [], sand = []
    for (const i of [...set, ...keep.keys()]) {
      if (this.stuck(i)) { hit.add(i); continue }
      const x = this.grid[i]
      if (!x) continue
      this.count(String(x.k) as GoalKey)
      if (this.sand[i]) { this.sand[i]--; sand.push(i); this.count('sand') }
      const p = keep.get(i)
      if (p) { x.p = p; if (p === 'r') x.k = -1; made.push({ id: x.id, i, p }) }
      else { gone.push({ id: x.id, i, k: x.k }); this.grid[i] = null }
    }
    const kelp: number[] = [], clams: number[] = [], foam: number[] = []
    for (const i of hit) {
      if (this.clam[i]) { clams.push(i); if (!--this.clam[i]) this.count('clam') }
      else if (this.foam[i]) { foam.push(i); this.foam[i] = 0; this.popped = true; this.count('bubble') }
      else if (this.kelp[i]) { kelp.push(i); this.kelp[i]--; this.count('kelp') }
    }
    const pts = (set.size + keep.size) * 10 * Math.min(combo, 8)
    this.score += pts
    out.push({ t: 'clear', gone, made, sand, kelp, clams, foam, blasts, pts, combo, goals: { ...this.goals }, score: this.score })
  }

  private fall(out: Step[]) { // pieces drop straight down and swim past gaps and obstacles
    const C = this.cols, moves: { id: number; to: number }[] = [], spawn: { id: number; k: number; to: number; from: number }[] = []
    for (let c = 0; c < C; c++) {
      const col: number[] = []
      for (let r = this.rows - 1; r >= 0; r--) if (this.open[r * C + c] && !this.stuck(r * C + c)) col.push(r * C + c)
      if (!col.length) continue
      const alive = col.map(i => this.grid[i]).filter(Boolean) as Piece[]
      const top = ((col[col.length - 1] / C) | 0)
      col.forEach((i, n) => {
        const p = alive[n]
        if (p) { if (this.grid[i] !== p) moves.push({ id: p.id, to: i }); this.grid[i] = p }
        else { const s = this.make(this.pal()); this.grid[i] = s; spawn.push({ id: s.id, k: s.k, to: i, from: top - 1 - (n - alive.length) }) }
      })
    }
    out.push({ t: 'fall', moves, spawn })
  }

  private shuffle(out: Step[]) {
    const spots = this.open.flatMap((o, i) => (o && !this.stuck(i) ? [i] : []))
    for (let n = 0; ; n++) {
      if (n > 1500) { this.state = 'lost'; return } // bubbles took over
      const f = spots.map(i => this.grid[i]!)
      for (let i = f.length; i > 1;) { const j = this.rand(i--); [f[i], f[j]] = [f[j], f[i]] }
      if (n > 150) f.forEach(p => { if (!p.p) p.k = this.pal() })
      spots.forEach((s, j) => (this.grid[s] = f[j]))
      if (!this.runs().length && this.legal().length) break
    }
    out.push({ t: 'shuffle', pieces: spots.map(to => ({ ...this.grid[to]!, to })) })
  }

  private finale(out: Step[]) {
    this.state = 'won'; this.leftover = this.moves; this.score += this.moves * 100
    const plain = this.grid.flatMap((p, i) => (p && !p.p ? [i] : [])), pick = new Set<number>()
    while (pick.size < Math.min(this.moves, 12, plain.length)) pick.add(plain[this.rand(plain.length)])
    if (!pick.size) return
    const made = [...pick].map(i => { const p = this.grid[i]!; p.p = this.rand(2) ? 'h' : 'v'; return { id: p.id, i, p: p.p } })
    out.push({ t: 'charge', made, score: this.score })
    this.blast(pick, new Map(), 2, out, []); this.fall(out); this.settle(out, [], 3)
  }
}
