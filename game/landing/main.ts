import '@fontsource/grandstander/latin-800.css'
import '@fontsource/grandstander/latin-900.css'
import '@fontsource/nunito/latin-700.css'
import '../src/worlds.css'
import './style.css'
import { WORLDS, icon, mountArt } from '../src/art'
import { Board } from '../src/board'
import { Game, type Level, type Power } from '../src/engine'
import { LEVELS, TUNING } from '../src/levels'
import { PLANTS, SKY, scenery } from '../src/scenery'
import { choose } from '../tools/bot'

mountArt()
const all = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)], one = (s: string) => document.querySelector<HTMLElement>(s)!
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---------- the five worlds ----------
const ABOUT = [
  ['Buried sand', 'Pip has lost some treasures under the sand. Match on top of it to dig them out.', 19],
  ['Tickly kelp', 'Kelp wraps around pals and holds them still. Match them, or match beside them, to set them free.', 29],
  ['Sleepy clams', 'Clams won’t move and won’t match. Two matches next door will talk them into opening.', 49],
  ['Cheeky bubbles', 'Pop at least one bubble every move, or they’ll spread to the pal next to them.', 69],
  ['Moving currents', 'After every move, the glowing rows drift one place along. Plan where your pals will be next.', 99],
] as const
// plants hug the edges of the screen, so words stay easy to read
const sides = (w: number) => `<svg class="side" viewBox="0 0 270 900">${PLANTS[w]()}</svg><svg class="side right" viewBox="410 0 190 900">${PLANTS[w]()}</svg>`
one('#worlds').innerHTML = WORLDS.map((w, i) => `<section class="world" data-world="${i}">
  <div class="scene" aria-hidden="true"><svg class="above" data-depth="${i === 3 ? -0.1 : 0.16}" viewBox="0 0 600 400" preserveAspectRatio="xMidYMin slice"><g>${SKY[i]}</g></svg><svg class="floor" data-depth="-.05" viewBox="0 0 600 900" preserveAspectRatio="xMidYMax slice">${scenery(i, '', '')}</svg>${sides(i)}</div>
  <svg class="edge" viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V30q150-40 300 0t300 0 300 0 300 0 300 0 300 0 300 0 300 0V60Z" fill="var(--top)"/></svg>
  <div class="wrap"><div class="words"><div class="guide" data-depth=".05"><div>${w.art}</div></div><div><p class="level">Levels ${i * 20 + 1} to ${i * 20 + 20}</p><h2>${w.name}</h2><p class="who">with ${w.guide} ${w.kind}</p><h3>${ABOUT[i][0]}</h3><p>${ABOUT[i][1]}</p></div></div><div class="demo" data-level="${ABOUT[i][2]}"></div></div></section>`).join('')
one('[data-guide]').innerHTML = WORLDS[0].art
one('.crew').innerHTML = WORLDS.map((w, i) => `<div style="animation-delay:-${i * 0.7}s">${w.art}</div>`).join('')
const wave = (c: string, d: number) => `<svg viewBox="0 0 2400 90" preserveAspectRatio="none" style="animation-duration:${d}s"><path d="M0 90V40q150-50 300 0t300 0 300 0 300 0 300 0 300 0 300 0 300 0V90Z" fill="${c}"/></svg>`
one('.hero .water').innerHTML = wave('#7fe6ee', 19) + wave('#a6f5ea', 13) + `<svg class="floor" viewBox="0 0 600 900" preserveAspectRatio="xMidYMax slice">${scenery(0, '', '')}</svg>${sides(0)}` +
  [[5, 40, 0, 62], [44, 24, 3, 54], [50, 80, 1, 70], [94, 34, 5, 74], [3, 78, 4, 58], [96, 76, 2, 50]].map(([x, y, k, s], i) => `<div class="pal" data-pull="${(i % 3) + 1}" style="left:${x}%;top:${y}%;width:${s}px"><i style="animation-delay:-${i * 0.9}s">${icon('s' + k)}</i></div>`).join('')
one('.low').innerHTML = wave('#35cdd6', 17) + wave('#0a4a68', 11)
all('.hero .water, .scene').forEach(e => e.insertAdjacentHTML('beforeend', [9, 27, 48, 66, 88].map((x, i) => `<em style="left:${x}%;--s:${10 + (i * 7) % 18}px;animation-duration:${9 + (i * 5) % 8}s;animation-delay:-${i * 3}s"></em>`).join('')))

// ---------- boards: the real game engine, playing itself until someone takes over ----------
const POWER: Record<string, [Level['setup'], [number, number]]> = {
  h: [[[2, 0, 1], [2, 1, 1, 'h'], [1, 2, 1], [2, 2, 3]], [7, 12]],
  b: [[[2, 1, 2], [2, 2, 2, 'b'], [1, 3, 2], [2, 3, 4]], [8, 13]],
  r: [[[2, 2, 0, 'r' as Power], [2, 3, 5], [0, 0, 5], [0, 4, 5], [1, 2, 5], [3, 0, 5], [4, 3, 5], [3, 4, 5]], [12, 13]],
}
class Demo {
  board = new Board(); game!: Game; busy = false; seen = false; handsOff = 0; run = 0; first = true
  level: Level; moves = 9; mini: string | undefined
  constructor(readonly el: HTMLElement) {
    this.mini = el.dataset.power; const n = +(el.dataset.level ?? 0)
    this.level = this.mini ? { name: '', map: Array(5).fill('.....'), pals: [0, 1, 2, 3, 4, 5], goals: { 0: 999 }, setup: POWER[this.mini][0] } : { ...LEVELS[n], teach: undefined }
    if (!this.mini) this.moves = TUNING[n][0]
    const w = WORLDS[+(el.closest<HTMLElement>('[data-world]')?.dataset.world ?? 0)]; this.board.tile = w.board; this.board.flow = w.flow
    el.style.aspectRatio = `${this.level.map[0].length}/${this.level.map.length}`
    el.append(this.board.el); el.setAttribute('role', 'img'); el.setAttribute('aria-label', this.mini ? 'A small board showing this power' : 'A live game board. Open the game to play with a keyboard.')
    this.reset(); this.input()
    new ResizeObserver(() => { if (this.seen) void this.fit() }).observe(el)
  }
  reset() { this.run++; this.first = true; this.game = new Game(this.level, this.moves, (Math.random() * 1e9) | 0); this.board.load(this.game) }
  fit() { return this.board.resize(this.el.clientWidth, this.el.clientHeight + 1) }
  show(on: boolean) { if (on === this.seen) return; this.seen = on; if (on) { void this.fit(); if (!calm.matches) void this.loop() } }
  private looping = false
  async loop() {
    if (this.looping) return; this.looping = true
    await this.board.wait(900)
    while (this.seen) {
      if (this.busy || document.hidden || performance.now() < this.handsOff) { await this.board.wait(400); continue }
      const m = this.mini && this.first ? POWER[this.mini][1] : choose(this.game, Math.random)
      await this.swap(m[0], m[1]); await this.board.wait(this.mini ? 1300 : 650)
      if (this.mini && !this.busy) { this.reset(); await this.board.wait(1300) }
    }
    this.looping = false
  }
  async swap(a: number, b: number) {
    if (this.busy) return; this.busy = true; this.board.selected = -1; const run = this.run
    await this.board.run(this.game.swap(a, b), () => run === this.run); this.first = false
    if (this.game.state !== 'play') { await this.board.wait(1100); this.reset() }
    this.busy = false
  }
  private input() {
    const c = this.board.el; let from = -1, x = 0, y = 0
    const touch = () => { this.handsOff = performance.now() + 7000 }
    c.onpointerdown = e => { touch(); if (this.busy) return; const i = this.board.at(e.clientX, e.clientY), s = this.board.selected; if (i < 0) return
      if (s >= 0 && this.game.adjacent(s, i)) { from = -1; void this.swap(s, i); return } from = i; x = e.clientX; y = e.clientY; this.board.selected = s === i ? -1 : i; this.board.refresh() }
    c.onpointermove = e => { if (from < 0 || this.busy || !e.buttons) return; const dx = e.clientX - x, dy = e.clientY - y; if (Math.max(Math.abs(dx), Math.abs(dy)) < this.board.cell * 0.45) return
      const to = from + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * this.game.cols), a = from; from = -1; touch(); if (this.game.adjacent(a, to)) void this.swap(a, to) }
    c.onpointercancel = () => { from = -1; this.board.selected = -1; this.board.refresh() }; c.onpointerup = () => { from = -1 }
  }
}
const demos = new Map(all('.demo').map(e => [e as Element, new Demo(e)]))
const watch = new IntersectionObserver(es => es.forEach(e => demos.get(e.target)!.show(e.isIntersecting)), { rootMargin: '80px' }); demos.forEach((_, e) => watch.observe(e))

// ---------- movement that follows the reader ----------
const swim = one('#swim'), bands = all('main > section, .world'), deep = all<any>('[data-depth]').map(e => ({ e, box: e.closest('section')!, k: +e.dataset.depth! }))
let queued = false, who = -1, last = 0
function scrolled() {
  queued = false; const y = scrollY, h = innerHeight, p = Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - h))
  swim.style.setProperty('--p', String(p)); swim.classList.toggle('back', y < last); last = y
  const at = bands.filter(b => b.getBoundingClientRect().top < h * 0.5).pop(), w = +(at?.dataset.world ?? 0)
  if (w !== who) { who = w; swim.lastElementChild!.innerHTML = WORLDS[w].art }
  if (!calm.matches) for (const d of deep) { const r = d.box.getBoundingClientRect(); if (r.bottom > -100 && r.top < h + 100) d.e.style.transform = `translateY(${(((r.top + r.height / 2 - h / 2) * -d.k) | 0)}px)` }
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scrolled) } }
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scrolled()
// pals in the first scene shy away from the pointer
const pals = all('.pal')
one('.hero').addEventListener('pointermove', e => { if (calm.matches || e.pointerType !== 'mouse') return
  for (const p of pals) { if (!p.offsetParent) continue; const x = p.offsetLeft + p.offsetWidth / 2, y = p.offsetTop + (p.offsetParent as HTMLElement).offsetTop + p.offsetWidth / 2, dx = x - e.pageX, dy = y - e.pageY, d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - d / 260) * 40 * +p.dataset.pull!; p.style.transform = `translate(${(dx / d) * push}px,${(dy / d) * push}px)` } })
