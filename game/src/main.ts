import '@fontsource/grandstander/latin-800.css'
import '@fontsource/grandstander/latin-900.css'
import '@fontsource/nunito/latin-700.css'
import './style.css'
import { WORLDS, goalIcon, goalName, icon, mountArt, use, worldOf } from './art'
import { apply, audio, play, setWorld, wake } from './audio'
import { Board } from './board'
import { Game, type Step } from './engine'
import { LEVELS, TUNING } from './levels'
import { reset, save, store } from './save'

mountArt()
const app = document.getElementById('app')!, $ = <T extends HTMLElement = HTMLElement>(s: string) => app.querySelector<T>(s)!
const N = LEVELS.length, reached = () => { let i = 0; while (i < N && save.stars[i]) i++; return i } // first level not yet won
const total = () => save.stars.reduce((a, b) => a + (b || 0), 0)
Object.assign(audio, { sound: save.sound, music: save.music })

// ---------- scenery and fixed layout ----------
const bubbles = [8, 22, 41, 63, 78, 92].map((x, i) => `<i style="left:${x}%;--s:${10 + (i * 7) % 16}px;animation-duration:${9 + (i * 5) % 8}s;animation-delay:-${i * 3}s"></i>`).join('')
const at = (id: string, c: string, spots: number[][]) => `<g color="${c}">${spots.map(([x, y, w, h]) => use(id, x, y, w, h ?? w)).join('')}</g>`
const PLANTS = [
  () => use('kelp', 20, 590, 70, 240) + use('kelp', 515, 570, 74, 255) + at('coral', '#ff6478', [[95, 735, 90, 82]]) + at('coral', '#b276ff', [[420, 745, 84, 76]]),
  () => [[4, 430, 84, 390], [66, 560, 70, 260], [470, 540, 74, 280], [526, 400, 88, 420], [128, 650, 52, 176]].map(k => use('kelp', k[0], k[1], k[2], k[3])).join('') + at('anem', '#ff7f5c', [[190, 745, 78]]) + at('anem', '#ffc93c', [[392, 752, 70]]),
  () => '<path d="M0 0h600v90Q560 60 520 120T430 60 330 100 230 50 130 110 0 130Z" fill="#b3568f" opacity=".5"/><path d="M0 0v620Q70 520 40 380T70 120 0 60ZM600 0v620q-70-100-40-240t-30-260 30-60Z" fill="#b3568f" opacity=".45"/>' + at('gem', '#7d8cff', [[60, 710, 100]]) + at('gem', '#3cc9c0', [[150, 760, 62]]) + at('gem', '#ff7fb0', [[440, 725, 92]]),
  () => '<circle cx="455" cy="150" r="120" fill="#fff6c9" opacity=".12"/><circle cx="455" cy="150" r="74" fill="#fff6c9"/><g fill="#eadf9f"><circle cx="432" cy="132" r="13"/><circle cx="478" cy="170" r="17"/><circle cx="474" cy="118" r="7"/></g><g fill="#fff" opacity=".8"><circle cx="80" cy="90" r="4"/><circle cx="170" cy="190" r="3"/><circle cx="250" cy="70" r="4"/><circle cx="330" cy="240" r="3"/><circle cx="60" cy="300" r="3"/><circle cx="560" cy="330" r="4"/></g>' + at('lily', '#ff9bc0', [[70, 725, 104]]) + at('lily', '#ffe07a', [[165, 768, 70]]) + at('lily', '#b7a2ff', [[430, 735, 98]]),
  () => '<g fill="#4ff0d0"><circle cx="90" cy="160" r="5"/><circle cx="210" cy="90" r="3"/><circle cx="510" cy="210" r="5"/><circle cx="400" cy="120" r="3"/><circle cx="60" cy="430" r="4"/><circle cx="545" cy="500" r="3"/><circle cx="300" cy="300" r="3"/></g>' + at('glow', '#4ff0d0', [[50, 700, 124]]) + at('glow', '#ff7fd0', [[160, 765, 70]]) + at('glow', '#ffd95e', [[430, 725, 104]]),
]
const scenery = (w: number) => `<g fill="#fff" opacity="var(--rays)"><path d="M80-20h70L40 920H-90ZM280-20h70l20 940H190ZM460-20h40l170 940H500Z"/></g><path d="M0 690q150-70 300-20t300-20v250H0Z" fill="var(--hill)" opacity=".5"/><path d="M0 800q150-50 300-10t300-10v120H0Z" fill="var(--sand)"/>${PLANTS[w]()}<path d="M0 850q160-40 320-6t280-8v64H0Z" fill="var(--sand2)"/>`
app.innerHTML = `
<div class="sea" aria-hidden="true"><svg id="scene" viewBox="0 0 600 900" preserveAspectRatio="xMidYMax slice"></svg>${bubbles}</div>
<main id="home" class="screen"><h1>Tidepool <br>Pals</h1><div class="pip"></div><button class="big" data-a="play"></button><div class="row"><button data-a="map">Reef map</button><button data-a="settings">Settings</button></div><div id="friends"></div></main>
<main id="map" class="screen" hidden><div class="top"><button data-a="home">Home</button><div class="pick"><button data-a="prev" aria-label="Previous world">‹</button><b id="wname"></b><button data-a="nextw" aria-label="Next world">›</button></div><span class="count">${icon('star')}<b id="total"></b></span></div><div id="mapbody"><aside id="side"></aside><div id="scroll"><div id="path"></div></div></div></main>
<main id="game" class="screen" hidden>
<div class="hud"><div class="box"><span>Moves</span><b id="moves"></b></div><div class="box" id="goals"></div><div class="box"><span>Score</span><b id="score"></b></div></div>
<div class="talk"><div class="buddy" aria-hidden="true"></div><p id="say" role="status"></p></div>
<div id="stage"><div id="frame"></div></div>
<div id="meter" role="img"></div>
<div class="bar"><button data-a="hint">Hint</button><button data-a="pause">Pause</button></div></main>
<div id="fly" aria-hidden="true"></div><div id="modal" hidden></div>`

const board = new Board(), frame = $('#frame'), modal = $('#modal')
frame.append(board.el); board.el.tabIndex = 0; board.el.setAttribute('role', 'application')
board.el.setAttribute('aria-label', 'Game board. Arrow keys move, Enter picks up a pal, then an arrow key swaps it.')

type Screen = 'home' | 'map' | 'game'
let screen: Screen = 'home', game: Game | null = null, level = 0, token = 0, busy = false, idle = 0, world = -1, shown = 0
const myWorld = () => worldOf(Math.min(reached(), N - 1))
function setLook(w: number) {
  setWorld(w); if (w === world) return
  world = w; app.dataset.world = String(w); $('#scene').innerHTML = scenery(w); $('.pip').innerHTML = $('.buddy').innerHTML = WORLDS[w].art
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', WORLDS[w].board)
}
function show(s: Screen) {
  screen = s; for (const id of ['home', 'map', 'game']) $('#' + id).hidden = id !== s
  app.dataset.screen = s; closeModal()
  if (s !== 'game') { token++; clearTimeout(idle); paw(null); $('#fly').innerHTML = '' }
  if (s === 'home') { setLook(myWorld()); drawHome() } if (s === 'map') drawMap()
}
function drawHome() { const r = reached(); $('#home .big').textContent = r < N ? `Play level ${(save.run?.level ?? r) + 1}` : 'Play again'
  const w = myWorld()
  $('#friends').innerHTML = WORLDS.map((x, i) => `<button data-friend="${i}" class="${i > w ? 'shut' : i === w ? 'now' : ''}" aria-label="${i > w ? `A new friend waits at level ${i * 20 + 1}` : `${x.guide} ${x.kind}, ${x.name}`}">${x.art}<span>${i > w ? `Level ${i * 20 + 1}` : x.guide}</span></button>`).join('')
}

// ---------- map: one world at a time ----------
const PER = 20, GAP = 96, H = PER * GAP + 420, node = (i: number): [number, number] => [180 + 98 * Math.sin(i * 0.95), H - 268 - i * GAP]
const worldStars = (w: number) => save.stars.slice(w * PER, w * PER + PER).reduce((a, b) => a + (b || 0), 0)
function drawMap(w = shown) {
  shown = w; setLook(w)
  const W = WORLDS[w], r = reached(), mine = myWorld(), first = w * PER, pts = Array.from({ length: PER }, (_, i) => node(i)), stars = worldStars(w)
  $('#total').textContent = String(total()); $('#wname').textContent = W.name
  $<HTMLButtonElement>('[data-a=prev]').disabled = w === 0; $<HTMLButtonElement>('[data-a=nextw]').disabled = w >= mine
  // three plants per level: each one gets its colour back when that star is won
  const plants = pts.map(([x, y], i) => [0, 1, 2].map(j => { const px = (x > 180 ? 12 : 232) + j * 38, s = [50, 62, 46][(i + j) % 3], on = (save.stars[first + i] || 0) > j; return `<g color="${on ? W.tints[(i + j) % 3] : 'var(--dim)'}" ${on ? '' : 'opacity=".75"'}>${use(W.deco, px + 20 - s / 2, y + 26 - s, s, s)}</g>` }).join('')).join('')
  const isles = pts.map(([x, y]) => { const c = x > 180 ? 70 : 290; return `<ellipse cx="${c}" cy="${y + 30}" rx="68" ry="22" fill="var(--sand)"/><ellipse cx="${c}" cy="${y + 26}" rx="62" ry="16" fill="var(--sand2)"/>` }).join('')
  // pals swim in the open water on the other side of the path
  const swim = pts.map(([x, y], i) => i % 2 || Math.abs(x - 180) < 30 ? '' : `<g transform="translate(${x > 180 ? 318 : 10} ${y - 62}) rotate(${i % 4 ? 8 : -8} 16 16)" opacity=".92">${use('s' + ((i / 2 + w) % 6), 0, 0, 34)}</g><g fill="none" stroke="#fff" stroke-width="2" opacity=".6"><circle cx="${x > 180 ? 312 : 50}" cy="${y - 74}" r="4"/><circle cx="${x > 180 ? 306 : 56}" cy="${y - 86}" r="2.5"/></g>`).join('')
  const next = WORLDS[w + 1], done = r >= first + PER
  $('#path').innerHTML = `<svg viewBox="0 0 360 ${H}" aria-hidden="true">${isles}${plants}${swim}<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="1 20"/></svg>
  <div class="gate" style="top:${(72 / H) * 100}%">${next ? `<span class="${done ? '' : 'shade'}">${next.art}</span>${done ? `<button data-a="nextw">Go to ${next.name}</button>` : `<p>Finish level ${first + PER} to meet a new friend</p>`}` : `<span>${W.art}</span><p>${done ? 'The whole reef is glowing. You did it!' : 'The last stretch of the reef'}</p>`}</div>
  <div class="meet" style="top:${((H - 104) / H) * 100}%"><span>${W.art}</span><div><b>${W.guide} ${W.kind}</b><p>${W.hello}</p></div></div>` +
    pts.map(([x, y], j) => { const i = first + j; return `<button class="node ${i < r ? 'done' : i === r ? 'now' : 'shut'}${(i + 1) % 10 ? '' : ' boss'}" style="left:${(x / 360) * 100}%;top:${(y / H) * 100}%" data-level="${i}" ${i > r ? 'disabled' : ''} aria-label="Level ${i + 1}, ${i > r ? 'locked' : (save.stars[i] || 0) + ' stars'}">${i === r ? W.art : ''}<b>${i + 1}</b>${i < r ? `<span>${[1, 2, 3].map(s => icon(s <= save.stars[i] ? 'star' : 'star0')).join('')}</span>` : ''}</button>` }).join('')
  $('#side').innerHTML = `<div class="host">${W.art}</div><h2>${W.guide}</h2><p>${W.hello}</p><div class="track"><i style="width:${(stars / 60) * 100}%"></i></div><p>${stars} of 60 ${W.reef} restored</p><div class="worlds">${WORLDS.map((x, i) => `<button data-friend="${i}" class="${i === w ? 'on' : ''}" ${i > mine ? 'disabled' : ''}><span class="${i > mine ? 'shade' : ''}">${x.art}</span>${x.name}</button>`).join('')}</div>`
  const sc = $('#scroll'), y = (node(Math.max(0, Math.min(r - first, PER - 1)))[1] / H) * $('#path').offsetHeight
  sc.scrollTop = r < first + 2 ? sc.scrollHeight : y - sc.clientHeight * 0.55
}

// ---------- windows ----------
let back: (() => void) | null = null // what Escape does while a window is open
function openModal(html: string, onBack: (() => void) | null) {
  modal.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; back = onBack
  modal.querySelector<HTMLElement>('.big')?.focus({ preventScroll: true })
}
function closeModal() { modal.hidden = true; modal.innerHTML = ''; back = null }
const goalList = (g: Record<string, number | undefined>) => Object.entries(g).map(([k, n]) => `<div class="goal" data-g="${k}">${goalIcon(k)}<b class="${n! <= 0 ? 'ok' : ''}">${n! <= 0 ? 'Done' : n}</b><i>${goalName(k)}</i></div>`).join('')
function card(i: number) {
  level = i; const [m, s2, s3] = TUNING[i], g = new Game(LEVELS[i], m, 1)
  openModal(`<div class="peek">${WORLDS[worldOf(i)].art}</div><h2>Level ${i + 1}</h2><p>${LEVELS[i].name}</p><div class="goals">${goalList(g.goals)}</div>${LEVELS[i].tip ? `<p class="tip">${LEVELS[i].tip}</p>` : ''}
  <p class="need">${m} moves. Finish with ${s2} left for 2 stars, ${s3} for 3.</p><button class="big" data-a="start">Dive in</button><button class="plain" data-a="tomap">Back to map</button>`, () => show('map'))
}
const toggle = (k: 'music' | 'sound' | 'buzz', t: string) => `<button class="toggle" role="switch" aria-checked="${save[k]}" data-t="${k}"><span>${t}</span><i></i></button>`
function settings() {
  openModal(`<h2>${screen === 'game' ? 'Paused' : 'Settings'}</h2>${toggle('music', 'Music')}${toggle('sound', 'Sound effects')}${'vibrate' in navigator ? toggle('buzz', 'Vibration') : ''}
  <button class="big" data-a="close">${screen === 'game' ? 'Keep playing' : 'Done'}</button>${screen === 'game' ? '<button class="plain" data-a="card">Restart level</button><button class="plain" data-a="tomap">Leave level</button>' : '<button class="plain" data-a="wipe">Start over from level 1</button>'}`, () => { closeModal(); poke() })
}

// ---------- playing ----------
function start(i: number, saved = save.run?.level === i ? save.run.game : undefined) {
  level = i; show('game'); const w = worldOf(i), me = ++token; shown = w; setLook(w); board.tile = WORLDS[w].board; board.flow = WORLDS[w].flow
  try { game = new Game(LEVELS[i], TUNING[i][0], (Math.random() * 2 ** 32) >>> 0, saved) } catch { game = new Game(LEVELS[i], TUNING[i][0], Date.now()) }
  $('#game').style.setProperty('--ratio', String(game.cols / game.rows))
  hud(game.goals, game.score); say(LEVELS[i].tip ?? greet(i)); board.load(game); fit(); save.run = { level: i, game: game.save() }; store()
  busy = true; void board.wait(600).then(() => { if (me === token) { busy = false; teach(); poke() } })
}
const CHEER = ['You\u2019ve got this!', 'Look for four in a row.', 'Take your time.', 'Power pals love company.', 'Start low, so more pals tumble in.']
const greet = (i: number) => (i % 20 === 0 ? WORLDS[worldOf(i)].hello : CHEER[i % CHEER.length])
const say = (t: string) => { $('#say').textContent = t }
function hud(goals: Record<string, number | undefined>, score: number) {
  $('#moves').textContent = String(game!.moves); $('#moves').classList.toggle('low', game!.moves <= 3); $('#score').textContent = score.toLocaleString('en')
  const [all, s2, s3] = TUNING[level], left = Math.max(0, game!.state === 'won' ? game!.leftover : game!.moves), pc = (n: number) => n <= s2 ? (n / s2) * 25 : n <= s3 ? 25 + ((n - s2) / (s3 - s2)) * 25 : 50 + ((n - s3) / (all - s3)) * 50
  $('#meter').innerHTML = `<i style="width:${pc(left)}%"></i>${[[0, 1], [s2, 2], [s3, 3]].map(([n, k]) => `<span style="left:${pc(n)}%">${icon(left >= n ? 'star' : 'star0')}</span>`).join('')}`
  $('#meter').setAttribute('aria-label', `On course for ${left >= s3 ? 3 : left >= s2 ? 2 : 1} stars`)
  const el = $('#goals'), ks = Object.keys(goals)
  if (el.dataset.k !== level + ks.join()) { el.dataset.k = level + ks.join(); el.innerHTML = goalList(goals); el.classList.toggle('many', ks.length > 3) }
  else for (const k of ks) { const b = el.querySelector(`[data-g="${k}"] b`)!, n = goals[k]!; b.textContent = n <= 0 ? 'Done' : String(n); b.className = n <= 0 ? 'ok' : '' }
}
function fit() { const s = $('#stage'); if (game && s.clientWidth) void board.resize(s.clientWidth - 12, s.clientHeight - 12).then(teach) }
const resizer = new ResizeObserver(fit); resizer.observe($('#stage'))
const buzz = (ms: number) => { if (save.buzz && 'vibrate' in navigator) navigator.vibrate(ms) }

board.onClear = s => {
  if (screen !== 'game') return
  hud(s.goals, s.score); if (s.blasts.length) buzz(25)
  if (s.combo > 2) say(['Splash!', 'Super splash!', 'Tidal wave!', 'Ocean magic!'][Math.min(s.combo - 3, 3)])
}
board.onSpread = g => { if (screen === 'game') { hud(g, +$('#score').textContent!.replace(/\D/g, '')); say('A bubble spread! Pop one every move.') } }
board.onGoal = (k, x, y) => { // collected pals swim up to the goal box
  const fly = $('#fly'), to = app.querySelector(`#goals [data-g="${k}"] svg`)
  if (!to || fly.childElementCount > 10 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = board.el.getBoundingClientRect(), b = to.getBoundingClientRect(), s = board.cell, e = document.createElement('div')
  e.style.cssText = `width:${s}px;height:${s}px;left:${a.left + x * s}px;top:${a.top + y * s}px`; e.innerHTML = goalIcon(k); fly.append(e)
  const dx = b.left + b.width / 2 - a.left - (x + 0.5) * s, dy = b.top + b.height / 2 - a.top - (y + 0.5) * s
  e.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.3 + 30}px,${dy * 0.4}px) scale(1.1)`, offset: 0.4 }, { transform: `translate(${dx}px,${dy}px) scale(${b.width / s})` }], { duration: 560 / board.speed, easing: 'ease-in' }).onfinish = () => { e.remove(); to.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 160) }
}
async function doSwap(a: number, b: number) {
  if (busy || !game || !modal.hidden) return
  const steps = game.swap(a, b); if (!steps.length) return
  const me = token, g = game; busy = true; clearTimeout(idle); board.selected = -1; paw(null)
  let stars = 0
  if (steps[0].t !== 'bad') {
    $('#moves').textContent = String(g.state === 'won' ? g.leftover : g.moves)
    // saved before the animation, so closing the game never loses a move or a win
    if (g.state === 'play') save.run = { level, game: g.save() }
    else {
      delete save.run
      if (g.state === 'won') { const [, s2, s3] = TUNING[level]; stars = g.leftover >= s3 ? 3 : g.leftover >= s2 ? 2 : 1; save.stars[level] = Math.max(save.stars[level] || 0, stars); save.best[level] = Math.max(save.best[level] || 0, g.score) }
    }
    store()
  }
  const alive = () => me === token, party = steps.findIndex(s => s.t === 'charge')
  await board.run(party < 0 ? steps : steps.slice(0, party), alive)
  if (alive() && party >= 0) { say(`${g.leftover} ${g.leftover === 1 ? 'move' : 'moves'} left. Wave party!`); await board.run(steps.slice(party) as Step[], alive) }
  if (!alive()) return
  if (g.state === 'play') { busy = false; if (steps.some(s => s.t === 'shuffle')) say('No swaps left, so the tide mixed them up.'); teach(); poke(); return }
  await board.wait(350); if (alive()) finish(g, stars)
}
function finish(g: Game, stars: number) {
  if (g.state === 'won') {
    play('win'); buzz(60); const last = level === N - 1, w = worldOf(level), end = level % PER === PER - 1, friend = end && !last ? WORLDS[w + 1] : null
    const row = `<div class="stars">${[1, 2, 3].map(i => `<div style="animation-delay:${i * 0.22}s">${icon(i <= stars ? 'star' : 'star0')}</div>`).join('')}</div>`
    openModal(friend || last
      ? `<div class="crew">${friend ? WORLDS[w].art + friend.art : WORLDS.map(x => x.art).join('')}</div><h2>${friend ? 'A new friend!' : 'You saved the reef!'}</h2>${row}<p>${friend ? `${WORLDS[w].name} is glowing again. ${friend.guide} ${friend.kind} is waiting in ${friend.name}.` : 'All 100 levels, five worlds and one very happy reef.'}</p>
        <button class="big" data-a="${friend ? 'nextworld' : 'tomap'}">${friend ? `Meet ${friend.guide}` : 'See your reef'}</button><button class="plain" data-a="card">Play it again</button>`
      : `<div class="peek">${WORLDS[w].art}</div><h2>Splash!</h2>${row}<p class="sum">${g.score.toLocaleString('en')}</p><p>${stars} of your ${WORLDS[w].reef} ${stars === 1 ? 'has its' : 'have their'} colour back.</p>
        <button class="big" data-a="next">Next level</button><button class="plain" data-a="tomap">See your reef</button>`, () => show('map'))
    const me = token; for (let i = 0; i < stars; i++) setTimeout(() => me === token && play('star', i), 300 + i * 220)
  } else {
    play('lose'); const left = Object.entries(g.goals).filter(([, n]) => n! > 0).map(([k, n]) => `${n} ${goalName(k)}`).join(' and ')
    openModal(`<div class="peek">${WORLDS[worldOf(level)].art}</div><h2>So close!</h2><p>Out of moves with ${left} to go.</p><button class="big" data-a="start">Try again</button><button class="plain" data-a="tomap">Back to map</button>`, () => show('map'))
  }
}
function poke() { clearTimeout(idle); if (screen === 'game' && !game?.teachMove()) idle = window.setTimeout(hint, 8000) }
function hint() { if (busy || !game || !modal.hidden || game.state !== 'play') return; const l = game.legal(); board.hint(game.teachMove() ?? l[Math.floor(Math.random() * l.length)]) }

// Pip's paw shows the first swap of a lesson
let hand: HTMLElement | null = null
function paw(m: [number, number] | null) {
  hand?.remove(); hand = null; if (!m || !game) return
  const C = game.cols, s = board.cell, p = (i: number) => `translate(${((i % C) + 0.35) * s}px,${(((i / C) | 0) + 0.4) * s}px)`
  hand = document.createElement('div'); hand.className = 'paw'; hand.style.width = s * (world > 0 ? 1.05 : 0.8) + 'px'
  hand.innerHTML = world > 0 ? WORLDS[world].art : '<svg viewBox="0 0 120 110"><g fill="#96603c" stroke="#fff" stroke-width="12" stroke-linejoin="round" paint-order="stroke"><circle cx="20" cy="50" r="13"/><circle cx="44" cy="24" r="14"/><circle cx="76" cy="24" r="14"/><circle cx="100" cy="50" r="13"/><ellipse cx="60" cy="72" rx="36" ry="30"/></g><g fill="#96603c"><circle cx="20" cy="50" r="13"/><circle cx="44" cy="24" r="14"/><circle cx="76" cy="24" r="14"/><circle cx="100" cy="50" r="13"/><ellipse cx="60" cy="72" rx="36" ry="30"/></g><g fill="#f0a892"><circle cx="20" cy="49" r="7"/><circle cx="44" cy="23" r="8"/><circle cx="76" cy="23" r="8"/><circle cx="100" cy="49" r="7"/><path d="M60 56c14 0 24 12 22 22-2 9-13 8-22 8s-20 1-22-8c-2-10 8-22 22-22Z"/></g></svg>'
  frame.append(hand); hand.animate([{ transform: p(m[0]), opacity: 0 }, { transform: p(m[0]), opacity: 1, offset: 0.2 }, { transform: p(m[1]), opacity: 1, offset: 0.7 }, { transform: p(m[1]), opacity: 0 }], { duration: 1700, iterations: Infinity, easing: 'ease-in-out' })
}
function teach() { const m = game?.teachMove(); if (screen === 'game' && m && !busy && modal.hidden) { paw(m); board.hint(m) } else paw(null) }

// ---------- input ----------
let down: { i: number; x: number; y: number } | null = null
board.el.addEventListener('pointerdown', e => {
  wake(); if (busy || !game) return; const i = board.at(e.clientX, e.clientY); board.cursor = -1
  if (i < 0) { board.selected = -1; return }
  if (board.selected >= 0 && game.adjacent(board.selected, i)) { const s = board.selected; down = null; void doSwap(s, i); return }
  board.selected = i; board.refresh(); down = { i, x: e.clientX, y: e.clientY }; try { board.el.setPointerCapture(e.pointerId) } catch { /* fine without */ } poke()
})
board.el.addEventListener('pointermove', e => {
  if (!down || busy || !game) return; const x = e.clientX - down.x, y = e.clientY - down.y
  if (Math.max(Math.abs(x), Math.abs(y)) < board.cell * 0.35) return
  const { i } = down, C = game.cols; down = null; board.selected = -1
  if (Math.abs(x) > Math.abs(y)) { const c = (i % C) + Math.sign(x); if (c >= 0 && c < C) void doSwap(i, i + Math.sign(x)) } else void doSwap(i, i + Math.sign(y) * C)
})
for (const t of ['pointerup', 'pointercancel']) board.el.addEventListener(t, () => { down = null })
board.el.addEventListener('keydown', e => {
  if (!game) return; const C = game.cols, d = ({ ArrowUp: -C, ArrowDown: C, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key]; wake()
  if (d) {
    e.preventDefault(); if (busy) return
    if (board.cursor < 0) { board.cursor = game.open.indexOf(true, 2 * C + 3); board.refresh(); return }
    const n = board.cursor + d; if (n < 0 || n >= game.open.length || !game.adjacent(board.cursor, n) || !game.open[n]) return
    const s = board.selected; board.cursor = n; board.refresh(); if (s >= 0) void doSwap(s, n)
  } else if ((e.key === 'Enter' || e.key === ' ') && board.cursor >= 0) { e.preventDefault(); if (!busy) { board.selected = board.selected >= 0 ? -1 : board.cursor; board.refresh() } }
})
/** Escape on a keyboard, and the back button or gesture on Android. False means there is nowhere left to go back to. */
function goBack() {
  if (back) back(); else if (screen === 'game' && modal.hidden) { clearTimeout(idle); settings() } else if (screen === 'map') show('home'); else return screen !== 'home'
  return true
}
Object.assign(window, { tidepoolBack: goBack })
addEventListener('keydown', e => {
  if (e.key === 'Escape') goBack()
  if (e.key === 'Tab' && !modal.hidden) { const f = [...modal.querySelectorAll<HTMLElement>('button')], i = f.indexOf(document.activeElement as HTMLElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus() }
})
app.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return
  wake(); play('tap')
  if (b.dataset.level) return card(+b.dataset.level)
  if (b.dataset.friend) { const w = +b.dataset.friend; if (w <= myWorld()) { shown = w; show('map') } else { const x = b.querySelector('span')!; x.textContent = 'Not yet!'; setTimeout(() => { x.textContent = `Level ${w * 20 + 1}` }, 1200) } return }
  const t = b.dataset.t as 'music' | 'sound' | 'buzz' | undefined
  if (t) { save[t] = !save[t]; store(); b.setAttribute('aria-checked', String(save[t])); Object.assign(audio, { sound: save.sound, music: save.music }); apply(); return }
  switch (b.dataset.a) {
    case 'play': if (save.run && LEVELS[save.run.level]) start(save.run.level); else if (reached() < N) card(reached()); else { shown = 0; show('map') } break
    case 'map': shown = myWorld(); show('map'); break
    case 'tomap': show('map'); break
    case 'prev': if (shown > 0) drawMap(shown - 1); break
    case 'nextw': if (shown < myWorld()) drawMap(shown + 1); break
    case 'nextworld': shown = worldOf(level + 1); show('map'); break
    case 'home': show('home'); break
    case 'settings': case 'pause': clearTimeout(idle); settings(); break
    case 'hint': hint(); poke(); break
    case 'close': closeModal(); teach(); poke(); break
    case 'card': token++; busy = false; delete save.run; store(); { const l = level; show('map'); card(l) } break
    case 'start': delete save.run; start(level); break
    case 'next': { const l = level + 1; shown = worldOf(l); show('map'); card(l) } break
    case 'wipe': openModal('<h2>Start over?</h2><p>This clears every star and level you have won.</p><button class="big" data-a="close">Keep my reef</button><button class="plain" data-a="wiped">Clear everything</button>', closeModal); break
    case 'wiped': reset(); show('home')
  }
})
// The hosted page can swap in a new version while someone is playing: put them back in their level.
const hot = (window as any).claude?.hot
const boot = (d?: { screen?: Screen }) => { shown = myWorld(); show(d?.screen === 'map' ? 'map' : 'home'); if (d?.screen === 'game' && save.run) start(save.run.level) }
hot?.snapshot?.(() => ({ screen })); if (hot?.ready) hot.ready(boot); else boot(hot?.data)
if (import.meta.env.MODE === 'test') (window as any).__tp = { board, get: () => ({ screen, busy, level, moves: game?.moves, state: game?.state, taught: game?.teachMove(), legal: busy ? [] : game?.legal(), cols: game?.cols, run: save.run?.level }), game: () => game }
// Installed from the web: keep a copy so the game opens offline. Android and hosted previews do not need it.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:' && !(window as any).Capacitor && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('./sw.js').catch(() => {})
