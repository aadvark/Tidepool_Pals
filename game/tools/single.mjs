// Packs the finished build into one HTML file, for hosts that take a single page.
import { readFileSync as rd, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
const d = 'dist/assets/', f = readdirSync(d), get = e => rd(d + f.find(x => x.endsWith(e)), 'utf8')
const css = get('.css').replace(/url\(([^)]+\.woff2)\)/g, (_, u) => `url(data:font/woff2;base64,${rd(d + u.replace(/["']/g, '').split('/').pop()).toString('base64')})`)
const js = get('.js').replaceAll('</script', '<\\/script')
let h = rd('dist/index.html', 'utf8').replace(/\s*<script[^>]*src=[^>]*><\/script>/, '').replace(/\s*<link rel="stylesheet"[^>]*>/, '')
h = h.replace('</head>', () => `<style>${css}</style></head>`).replace('</body>', () => `<script type="module">${js}</script></body>`)
h = h.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
mkdirSync('dist-single', { recursive: true }); writeFileSync('dist-single/index.html', h); console.log('dist-single/index.html', (h.length / 1024 | 0) + ' kB')
