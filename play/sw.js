// Keeps the whole game on the device, so it opens without a connection.
const CACHE = 'tidepool-pals'
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), page = await fetch('./', { cache: 'no-cache' }), html = await page.clone().text()
  await c.put('./', page)
  const files = [...new Set([...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m => m[1]))]; await c.addAll(files)
  for (const f of files.filter(f => f.endsWith('.css'))) { const base = new URL(f, location.href), css = await (await c.match(f)).text(); await c.addAll([...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m => new URL(m[1].replace(/["']/g, ''), base).href).filter(u => u.startsWith('http') && u.endsWith('.woff2')))]) }
  await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  // the page: newest version when online. Everything else has a unique name per version, so the saved copy is right.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put('./', k)) } return r }).catch(() => caches.match('./')))
  else e.respondWith(caches.match(e.request).then(m => m ?? fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)) } return r })))
})
