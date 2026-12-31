import raw from './art.svg?raw'
import more from './guides.svg?raw'
import type { Power } from './engine'
export const mountArt = () => document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${raw}${more}</defs></svg>`)
export const use = (id: string, x = 0, y = 0, w = 100, h = w, extra = '') => `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`
export const icon = (id: string, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true">${use(id, 0, 0, +box.split(' ')[2], +box.split(' ')[3])}</svg>`
const guide = (id: string) => icon(id, '0 0 240 210')
export interface World { name: string; guide: string; kind: string; art: string; hello: string; reef: string; deco: string; tints: string[]; board: string; flow: string }
/** Each world has its own guide, plants and colours. Page colours are in style.css under data-world. */
export const WORLDS: World[] = [
  { name: 'Sunny Shallows', guide: 'Pip', kind: 'the otter', art: guide('pip'), hello: 'Let\u2019s bring the colour back!', reef: 'coral', deco: 'coral', tints: ['#ff6478', '#ffb02e', '#b276ff'], board: '#0a5f7f', flow: '#1b86a8' },
  { name: 'Kelp Garden', guide: 'Saffy', kind: 'the seahorse', art: guide('g1'), hello: 'Mind the kelp, it\u2019s ticklish!', reef: 'anemones', deco: 'anem', tints: ['#ff7f5c', '#ff6fa5', '#ffc93c'], board: '#0c5a55', flow: '#1d8a7c' },
  { name: 'Pearl Grotto', guide: 'Inky', kind: 'the octopus', art: guide('g2'), hello: 'Eight arms, and I still need your help!', reef: 'crystals', deco: 'gem', tints: ['#7d8cff', '#ff7fb0', '#3cc9c0'], board: '#5b2f68', flow: '#83509a' },
  { name: 'Moonlight Lagoon', guide: 'Luna', kind: 'the axolotl', art: guide('g3'), hello: 'Shh, the bubbles are waking up.', reef: 'lilies', deco: 'lily', tints: ['#ff9bc0', '#ffe07a', '#b7a2ff'], board: '#252a69', flow: '#4650a6' },
  { name: 'The Deep Glow', guide: 'Glim', kind: 'the anglerfish', art: guide('g4'), hello: 'Stay close, I\u2019ll light the way.', reef: 'glow caps', deco: 'glow', tints: ['#4ff0d0', '#ffd95e', '#ff7fd0'], board: '#07324a', flow: '#14648a' },
]
export const worldOf = (level: number) => Math.min(WORLDS.length - 1, Math.floor(level / 20))
export const NAMES = ['Twinkle', 'Wobble', 'Coco', 'Puff', 'Shelly', 'Bloop']
export const COLORS = ['#ff8a3a', '#b276ff', '#ff6fa5', '#ffd326', '#2fb765', '#3d92ff']
export const goalIcon = (g: string) => g === 'sand' ? '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="12" y="12" width="76" height="76" rx="20" fill="#e9b456"/><rect x="12" y="12" width="76" height="62" rx="20" fill="#ffdc8c"/></svg>'
  : g === 'kelp' ? icon('kelp1') : g === 'clam' ? icon('clam2') : g === 'bubble' ? icon('foam')
  : g === 'pearl' ? icon('s6') : g === 'wave' || g === 'splash' ? `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#1a8fb5"/>${use(g === 'wave' ? 'ph' : 'pb', 14, 14, 72)}</svg>` : icon('s' + g)
export const goalName = (g: string) => (({ sand: 'Sand', wave: 'Waves', splash: 'Splashes', pearl: 'Rainbow pearl', kelp: 'Kelp', clam: 'Clams', bubble: 'Bubbles' }) as Record<string, string>)[g] ?? NAMES[+g]

/** Draws every pal once at the size needed, so the board only copies ready-made pictures. */
export async function sprites(px: number) {
  const out = new Map<string, HTMLCanvasElement>(), jobs: Promise<void>[] = []
  const add = (key: string, body: string) => jobs.push((async () => {
    const im = new Image()
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100"><defs>${raw}</defs>${body}</svg>`)
    await im.decode()
    const c = document.createElement('canvas'); c.width = c.height = px
    c.getContext('2d')!.drawImage(im, 0, 0, px, px); out.set(key, c)
  })())
  for (let k = 0; k < 6; k++) for (const p of ['', 'h', 'v', 'b']) add(k + p, use('s' + k) + (p ? use('p' + p) : ''))
  add('r', use('s6')); for (const b of ['kelp1', 'kelp2', 'clam1', 'clam2', 'foam']) add(b, use(b)); await Promise.all(jobs)
  return out
}
export const key = (k: number, p: Power) => (p === 'r' ? 'r' : k + p)
