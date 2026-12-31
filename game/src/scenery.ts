import { use } from './art'
const at = (id: string, c: string, spots: number[][]) => `<g color="${c}">${spots.map(([x, y, w, h]) => use(id, x, y, w, h ?? w)).join('')}</g>`
/** What hangs above: cave roof, moon and stars, drifting lights. */
export const SKY = ['', '',
  '<path d="M0 0h600v90Q560 60 520 120T430 60 330 100 230 50 130 110 0 130Z" fill="#b3568f" opacity=".5"/><path d="M0 0v620Q70 520 40 380T70 120 0 60ZM600 0v620q-70-100-40-240t-30-260 30-60Z" fill="#b3568f" opacity=".45"/>',
  '<circle cx="455" cy="150" r="120" fill="#fff6c9" opacity=".12"/><circle cx="455" cy="150" r="74" fill="#fff6c9"/><g fill="#eadf9f"><circle cx="432" cy="132" r="13"/><circle cx="478" cy="170" r="17"/><circle cx="474" cy="118" r="7"/></g><g fill="#fff" opacity=".8"><circle cx="80" cy="90" r="4"/><circle cx="170" cy="190" r="3"/><circle cx="250" cy="70" r="4"/><circle cx="330" cy="240" r="3"/><circle cx="60" cy="300" r="3"/><circle cx="560" cy="330" r="4"/></g>',
  '<g fill="#4ff0d0"><circle cx="90" cy="160" r="5"/><circle cx="210" cy="90" r="3"/><circle cx="510" cy="210" r="5"/><circle cx="400" cy="120" r="3"/><circle cx="60" cy="430" r="4"/><circle cx="545" cy="500" r="3"/><circle cx="300" cy="300" r="3"/></g>',
]
export const PLANTS = [
  () => use('kelp', 20, 590, 70, 240) + use('kelp', 515, 570, 74, 255) + at('coral', '#ff6478', [[95, 735, 90, 82]]) + at('coral', '#b276ff', [[420, 745, 84, 76]]),
  () => [[4, 430, 84, 390], [66, 560, 70, 260], [470, 540, 74, 280], [526, 400, 88, 420], [128, 650, 52, 176]].map(k => use('kelp', k[0], k[1], k[2], k[3])).join('') + at('anem', '#ff7f5c', [[190, 745, 78]]) + at('anem', '#ffc93c', [[392, 752, 70]]),
  () => at('gem', '#7d8cff', [[60, 710, 100]]) + at('gem', '#3cc9c0', [[150, 760, 62]]) + at('gem', '#ff7fb0', [[440, 725, 92]]),
  () => at('lily', '#ff9bc0', [[70, 725, 104]]) + at('lily', '#ffe07a', [[165, 768, 70]]) + at('lily', '#b7a2ff', [[430, 735, 98]]),
  () => at('glow', '#4ff0d0', [[50, 700, 124]]) + at('glow', '#ff7fd0', [[160, 765, 70]]) + at('glow', '#ffd95e', [[430, 725, 104]]),
]
/** Drawn for a 600 by 900 view that crops from the top. */
export const scenery = (w: number, sky = SKY[w], plants = PLANTS[w]()) => `<g fill="#fff" opacity="var(--rays)"><path d="M80-20h70L40 920H-90ZM280-20h70l20 940H190ZM460-20h40l170 940H500Z"/></g><path d="M0 690q150-70 300-20t300-20v250H0Z" fill="var(--hill)" opacity=".5"/><path d="M0 800q150-50 300-10t300-10v120H0Z" fill="var(--sand)"/>${sky}${plants}<path d="M0 850q160-40 320-6t280-8v64H0Z" fill="var(--sand2)"/>`
