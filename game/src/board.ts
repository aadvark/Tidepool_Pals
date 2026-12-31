import type { Game, Goals, Power, Step } from './engine'
import { COLORS, key, sprites } from './art'
import { play } from './audio'
interface Pc { id: number; k: number; p: Power; x: number; y: number; s: number; sx: number; a: number }
interface Tween { o: any; f: string; from: number; to: number; t0: number; d: number; e: (t: number) => number }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; c: string; t: number; life: number; ring?: boolean }
interface Fx { t0: number; d: number; draw: (c: CanvasRenderingContext2D, t: number) => void }
const out = (t: number) => 1 - (1 - t) ** 3, io = (t: number) => t * t * (3 - 2 * t)
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
const drop = (t: number) => (t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.055 * Math.sin(((t - 0.72) / 0.28) * Math.PI))
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** Draws the board and plays engine steps. x and y are measured in cells. */
export class Board {
  readonly el = document.createElement('canvas')
  private c = this.el.getContext('2d')!
  private pcs = new Map<number, Pc>(); private tw: Tween[] = []; private bits: Bit[] = []; private fx: Fx[] = []
  private img = new Map<string, HTMLCanvasElement>(); private raf = 0; private last = 0; private job = 0
  private g!: Game; private sand: number[] = []; private kelp: number[] = []; private clam: number[] = []; private foam: number[] = []; private rows = new Map<number, number>(); tile = '#0a5f7f'; flow = '#1b86a8'; private pops = new Map<number, number>(); cell = 40; private dpr = 1
  selected = -1; cursor = -1; private hintIds: number[] = []; private hintAt = 0
  speed = 1
  onGoal: (k: string, x: number, y: number) => void = () => {}
  onSpread: (g: Goals) => void = () => {}
  onClear: (s: Extract<Step, { t: 'clear' }>) => void = () => {}

  load(g: Game) {
    this.g = g; this.sand = [...g.sand]; this.kelp = [...g.kelp]; this.clam = [...g.clam]; this.foam = [...g.foam]; this.rows = new Map(g.level.currents ?? []); this.pops.clear(); this.pcs.clear(); this.tw = []; this.bits = []; this.fx = []; this.hintIds = []; this.selected = this.cursor = -1
    g.grid.forEach((p, i) => { if (p) { const q = this.add(p.id, p.k, p.p, i); q.s = 0; this.to(q, 's', 1, 320, back, ((i / g.cols) | 0) * 35 + (i % g.cols) * 18) } })
    this.wake()
  }
  private add(id: number, k: number, p: Power, i: number, y = (i / this.g.cols) | 0): Pc { const q = { id, k, p, x: i % this.g.cols, y, s: 1, sx: 1, a: 1 }; this.pcs.set(id, q); return q }
  async resize(w: number, h: number) {
    if (!this.g || w < 40 || h < 40) return
    this.cell = Math.floor(Math.min(w / this.g.cols, h / this.g.rows)); this.dpr = Math.min(devicePixelRatio || 1, 2.5)
    const W = this.cell * this.g.cols, H = this.cell * this.g.rows
    this.el.style.width = W + 'px'; this.el.style.height = H + 'px'; this.el.width = W * this.dpr; this.el.height = H * this.dpr
    this.wake(); const n = ++this.job, img = await sprites(Math.round(this.cell * this.dpr * 0.92))
    if (n === this.job) { this.img = img; this.wake() }
  }
  private to(o: any, f: string, to: number, d: number, e = out, delay = 0, from?: number) {
    this.tw = this.tw.filter(t => !(t.o === o && t.f === f))
    this.tw.push({ o, f, from: from ?? o[f], to, t0: performance.now() + delay / this.speed, d: d / this.speed, e }); this.wake()
  }
  wait(ms: number) { return new Promise<void>(r => setTimeout(r, ms / this.speed)) }
  private wake() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame) } }
  refresh() { this.wake() }
  hint(cells: number[]) { this.hintIds = cells.map(i => this.g.grid[i]?.id ?? -1); this.hintAt = performance.now(); this.wake() }
  at(px: number, py: number) { // canvas pixel to cell index
    const b = this.el.getBoundingClientRect(), c = Math.floor((px - b.left) / this.cell), r = Math.floor((py - b.top) / this.cell)
    return c < 0 || r < 0 || c >= this.g.cols || r >= this.g.rows || !this.g.open[r * this.g.cols + c] ? -1 : r * this.g.cols + c
  }

  async run(steps: Step[], alive: () => boolean) {
    const C = this.g.cols, X = (i: number) => i % C, Y = (i: number) => (i / C) | 0, at = (i: number) => [...this.pcs.values()].find(p => p.x === X(i) && p.y === Y(i))
    this.hintIds = []
    for (const s of steps) {
      if (!alive()) return
      if (s.t === 'swap' || s.t === 'bad') {
        const a = at(s.a), b = at(s.b); if (!a || !b) continue
        const go = (p: Pc, i: number) => { this.to(p, 'x', X(i), 170, io); this.to(p, 'y', Y(i), 170, io) }
        play('swap'); go(a, s.b); go(b, s.a); await this.wait(180)
        if (s.t === 'bad') { play('bad'); go(a, s.a); go(b, s.b); await this.wait(180) }
      }
      if (s.t === 'charge') {
        for (const m of s.made) { const p = this.pcs.get(m.id)!; p.p = m.p; this.to(p, 's', 1, 300, back, 0, 1.5); this.ring(X(m.i), Y(m.i)); play('made'); await this.wait(70); if (!alive()) return }
        await this.wait(200)
      }
      if (s.t === 'clear') {
        for (const b of s.blasts) this.blast(b.p, X(b.i), Y(b.i), b.size)
        play('match', s.combo - 1); if (s.made.length) play('made')
        const src = s.blasts.map(b => b.i)
        let longest = 0
        for (const g of s.gone) {
          const p = this.pcs.get(g.id); if (!p) continue
          const wait = src.length ? Math.min(...src.map(i => Math.abs(X(i) - X(g.i)) + Math.abs(Y(i) - Y(g.i)))) * 28 : 0
          longest = Math.max(longest, wait)
          this.to(p, 's', 1.28, 80, out, wait); setTimeout(() => { if (alive() && this.pcs.has(p.id)) { this.to(p, 's', 0, 130, io); this.to(p, 'a', 0, 130, io); this.burst(p.x, p.y, COLORS[g.k] ?? '#fff', src.length ? 4 : 6); if (g.k >= 0) this.onGoal(String(g.k), p.x, p.y) } }, (wait + 80) / this.speed)
        }
        for (const i of s.sand) { this.sand[i]--; this.burst(X(i), Y(i), '#e9b456', 5); this.onGoal('sand', X(i), Y(i)) }
        for (const i of s.kelp) { this.kelp[i]--; this.bump(i); this.burst(X(i), Y(i), '#27b67e', 7); this.onGoal('kelp', X(i), Y(i)) }
        for (const i of s.clams) { this.clam[i]--; this.bump(i); this.burst(X(i), Y(i), '#b79af0', 6); play('clam'); if (!this.clam[i]) { this.ring(X(i), Y(i)); this.onGoal('clam', X(i), Y(i)) } }
        for (const i of s.foam) { this.foam[i] = 0; this.ring(X(i), Y(i)); this.burst(X(i), Y(i), '#e4fbff', 9); play('pop'); this.onGoal('bubble', X(i), Y(i)) }
        for (const m of s.made) { const p = this.pcs.get(m.id)!; if (p.k >= 0) this.onGoal(String(p.k), p.x, p.y); p.p = m.p; if (m.p === 'r') p.k = -1; this.to(p, 's', 1, 420, back, 60, 1.6); this.ring(p.x, p.y) }
        const all = [...s.gone, ...s.made, ...s.kelp.map(i => ({ i }))]
        this.text(s.pts, all.reduce((n, g) => n + X(g.i), 0) / all.length, all.reduce((n, g) => n + Y(g.i), 0) / all.length)
        this.onClear(s); await this.wait(220 + longest); if (!alive()) return
        s.gone.forEach(g => this.pcs.delete(g.id))
      }
      if (s.t === 'fall') {
        let far = 0
        const go = (p: Pc, i: number) => { const d = Y(i) - p.y, ms = 150 + 75 * Math.sqrt(d) * 1.6; far = Math.max(far, ms); this.to(p, 'y', Y(i), ms, drop); this.to(p, 'sx', 1, 160, out, ms * 0.72, 1.14) }
        s.moves.forEach(m => go(this.pcs.get(m.id)!, m.to))
        s.spawn.forEach(m => go(this.add(m.id, m.k, '', m.to, m.from), m.to))
        await this.wait(far + 30)
      }
      if (s.t === 'spread') {
        const p = this.pcs.get(s.id); if (p) { this.to(p, 's', 0, 160, io); await this.wait(120); this.pcs.delete(s.id) }
        this.foam[s.to] = 1; this.bump(s.to); play('pop'); this.onSpread(s.goals); await this.wait(200)
      }
      if (s.t === 'current') {
        play('flow'); const ghosts: Pc[] = []
        for (const m of s.moves) {
          const p = this.pcs.get(m.id)!, to = X(m.to)
          if (m.wrap) { const g = { ...p, id: -1 - Y(m.to) }; this.pcs.set(g.id, g); ghosts.push(g); this.to(g, 'x', p.x + m.wrap, 280, io); p.x = to - m.wrap }
          this.to(p, 'x', to, 280, io)
        }
        await this.wait(300); ghosts.forEach(g => this.pcs.delete(g.id)); if (!alive()) return
      }
      if (s.t === 'shuffle') {
        const n = new Set(s.pieces.map(p => p.id)); for (const id of this.pcs.keys()) if (!n.has(id)) this.pcs.delete(id)
        for (const q of s.pieces) { const p = this.pcs.get(q.id)!; p.k = q.k; p.p = q.p; this.to(p, 'x', X(q.to), 500, io); this.to(p, 'y', Y(q.to), 500, io) }
        play('h'); await this.wait(560)
      }
    }
  }
  private burst(x: number, y: number, c: string, n: number) {
    if (calm.matches) return
    if (this.bits.length > 160) n = 2
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1.5 + Math.random() * 3.5, ring = i % 3 === 2; this.bits.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (ring ? 2 : 0), r: 0.05 + Math.random() * 0.09, c: ring ? '#fff' : c, t: 0, life: 0.4 + Math.random() * 0.4, ring }) }
  }
  private effect(d: number, draw: Fx['draw']) { this.fx.push({ t0: performance.now(), d: d / this.speed, draw }); this.wake() }
  private ring(x: number, y: number) { this.effect(420, (c, t) => { c.globalAlpha = 1 - t; c.strokeStyle = '#fff'; c.lineWidth = 0.1 * (1 - t) + 0.01; c.beginPath(); c.arc(x + 0.5, y + 0.5, 0.35 + out(t) * 0.6, 0, 7); c.stroke() }) }
  private text(n: number, x: number, y: number) {
    x = Math.min(Math.max(x, 0.4), this.g.cols - 1.4)
    this.effect(850, (c, t) => { c.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1; c.font = `900 ${0.42 + Math.min(n, 600) / 1800}px Grandstander,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 0.14; c.strokeStyle = '#0a4a68'; c.fillStyle = '#fff'; const Y = Math.max(0.6, y + 0.65) - out(t) * 0.6; c.strokeText(String(n), x + 0.5, Y); c.fillText(String(n), x + 0.5, Y) })
  }
  private blast(p: Power, x: number, y: number, size: number) {
    const { cols: C, rows: R } = this.g
    if (p === 'h' || p === 'v') {
      play('h')
      this.effect(420, (c, t) => {
        const e = out(t), w = (0.75 * (1 - t) + 0.05) * size; c.globalAlpha = (1 - t) * 0.85
        for (const [col, k] of [['#7ff0ff', 1], ['#fff', 0.5]] as const) { c.fillStyle = col; c.beginPath()
          if (p === 'h') c.roundRect(x + 0.5 - e * C, y + 0.5 - (w * k) / 2, 2 * e * C, w * k, w / 2); else c.roundRect(x + 0.5 - (w * k) / 2, y + 0.5 - e * R, w * k, 2 * e * R, w / 2)
          c.fill() }
      })
    }
    if (p === 'b') { play('b'); this.effect(460, (c, t) => { const r = (1.5 + (size - 1)) * out(t); c.globalAlpha = (1 - t) * 0.7; c.fillStyle = '#bff6ff'; c.beginPath(); c.arc(x + 0.5, y + 0.5, r, 0, 7); c.fill(); c.lineWidth = 0.16; c.strokeStyle = '#fff'; c.stroke() }); this.shake() }
    if (p === 'r') { play('r'); ['#ff6478', '#ffd23f', '#3fd68b', '#3d92ff'].forEach((s, i) => this.effect(700, (c, t) => { c.globalAlpha = 1 - t; c.lineWidth = 0.28; c.strokeStyle = s; c.beginPath(); c.arc(x + 0.5, y + 0.5, Math.max(0, out(t) * 8 - i * 0.3), 0, 7); c.stroke() })) }
  }
  private bump(i: number) { this.pops.set(i, performance.now()); this.effect(260, () => {}) }
  private shake() { if (!calm.matches) this.el.animate([{ transform: 'none' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], 160) }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000), c = this.c, u = this.cell * this.dpr, { cols: C, rows: R } = this.g; this.last = now
    this.tw = this.tw.filter(t => { if (now < t.t0) { if (t.f === 's' && t.from === 0) t.o.s = 0; return true } const q = Math.min(1, (now - t.t0) / t.d); t.o[t.f] = t.from + (t.to - t.from) * t.e(q); if (q === 1) t.o[t.f] = t.to; return q < 1 })
    c.setTransform(u, 0, 0, u, 0, 0); c.clearRect(0, 0, C, R)
    this.g.open.forEach((o, i) => {
      if (!o) return
      const x = i % C, y = (i / C) | 0, n = this.sand[i]
      const flow = this.rows.get(y); c.fillStyle = flow ? this.flow : this.tile; c.fillRect(x - 0.01, y - 0.01, 1.02, 1.02)
      if (n) { c.fillStyle = n > 1 ? '#a8672a' : '#e0a744'; c.beginPath(); c.roundRect(x + 0.03, y + 0.03, 0.94, 0.94, 0.22); c.fill(); c.fillStyle = n > 1 ? '#cf8f45' : '#ffdc8c'; c.beginPath(); c.roundRect(x + 0.03, y + 0.03, 0.94, 0.84, 0.22); c.fill()
        c.fillStyle = n > 1 ? '#a8672a' : '#e9b456'; for (const [a, b] of [[0.14, 0.18], [0.84, 0.14], [0.12, 0.74], [0.86, 0.72]]) { c.beginPath(); c.arc(x + a, y + b, 0.035, 0, 7); c.fill() } }
      else { c.fillStyle = '#ffffff1c'; c.beginPath(); c.roundRect(x + 0.04, y + 0.04, 0.92, 0.92, 0.22); c.fill() }
      if (flow) { c.strokeStyle = '#ffffff8c'; c.lineWidth = 0.09; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (const a of [-0.36, 0.36]) { const m = x + 0.5 + a; c.moveTo(m - 0.05 * flow, y + 0.38); c.lineTo(m + 0.06 * flow, y + 0.5); c.lineTo(m - 0.05 * flow, y + 0.62) } c.stroke() }
    })
    const mark = (i: number, s: string) => { c.strokeStyle = s; c.lineWidth = 0.08; c.beginPath(); c.roundRect((i % C) + 0.05, ((i / C) | 0) + 0.05, 0.9, 0.9, 0.22); c.stroke() }
    if (this.selected >= 0) mark(this.selected, '#fff'); if (this.cursor >= 0) mark(this.cursor, '#ffd23f')
    const hint = this.hintIds.length && now - this.hintAt < 2400
    if (this.img.size) for (const p of this.pcs.values()) {
      if (p.s <= 0 || p.a <= 0) continue
      const sel = this.selected >= 0 && p.x + p.y * C === this.selected, w = (hint && this.hintIds.includes(p.id)) || sel ? Math.sin((now - this.hintAt) / 75) * 0.14 : 0
      c.save(); c.translate(p.x + 0.5, p.y + 0.5 + (p.sx - 1) * 0.35); c.rotate(w); c.scale(p.s * p.sx, p.s * (2 - p.sx)); c.globalAlpha = p.a
      c.drawImage(this.img.get(key(p.k, p.p))!, -0.46, -0.46, 0.92, 0.92); c.restore()
    }
    // obstacles sit on top of the pals swimming behind them
    if (this.img.size) this.g.open.forEach((_, i) => {
      const id = this.clam[i] ? 'clam' + this.clam[i] : this.foam[i] ? 'foam' : this.kelp[i] ? 'kelp' + this.kelp[i] : ''; if (!id) return
      const t = Math.min(1, (now - (this.pops.get(i) ?? 0)) / 260), z = (1 + 0.22 * Math.sin(t * Math.PI)) * (id[0] === 'k' ? 1 : 0.94), x = (i % C) + 0.5, y = ((i / C) | 0) + 0.5
      if (id[0] !== 'k') { c.fillStyle = this.tile; c.fillRect(x - 0.5, y - 0.5, 1, 1) }
      c.drawImage(this.img.get(id)!, x - z / 2, y - z / 2, z, z)
    })
    this.fx = this.fx.filter(f => { const t = (now - f.t0) / f.d; if (t >= 1) return false; c.save(); f.draw(c, Math.max(0, t)); c.restore(); return true })
    this.bits = this.bits.filter(b => {
      b.t += dt; if (b.t > b.life) return false
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.ring ? -3 : 9) * dt; c.globalAlpha = 1 - b.t / b.life; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7)
      if (b.ring) { c.strokeStyle = b.c; c.lineWidth = 0.03; c.stroke() } else { c.fillStyle = b.c; c.fill() } return true
    }); c.globalAlpha = 1
    // stop drawing when nothing moves, to save battery
    this.raf = this.tw.length || this.fx.length || this.bits.length || hint || this.selected >= 0 ? requestAnimationFrame(this.frame) : 0
  }
}
