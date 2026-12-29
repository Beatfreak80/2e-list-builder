// Keeps the app usable with no signal. Pages come from the network when there is one, so a new release shows at once.
const CACHE = 'lists-v1'

async function storePage(cache, response) {
  const html = await response.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m => new URL(m[1], self.registration.scope).href)
  await cache.put(self.registration.scope, response)
  await Promise.all(assets.map(async url => {
    if (await cache.match(url, { ignoreVary: true })) return
    const file = await fetch(url)
    if (!file.ok) return
    if (url.endsWith('.css')) {
      // Fonts load before this worker takes over, so fetch the ones we use now.
      const fonts = [...(await file.clone().text()).matchAll(/url\(["']?([^"')]*-latin-(?!ext)[^"')]*\.woff2)/g)].map(m => new URL(m[1], url).href)
      await Promise.all([...new Set(fonts)].map(f => cache.add(f)))
    }
    await cache.put(url, file)
  }))
  // Drop files left over from earlier releases.
  const keep = new Set(assets)
  for (const req of await cache.keys()) if (/\/assets\/index-/.test(req.url) && !keep.has(req.url)) await cache.delete(req)
}

self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then(async cache => storePage(cache, await fetch(self.registration.scope, { cache: 'no-cache' }))))
})
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.endsWith('/version.json')) return
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async cache => {
      try {
        const fresh = await fetch(e.request)
        if (fresh.ok) e.waitUntil(storePage(cache, fresh.clone()))
        return fresh
      } catch { return (await cache.match(self.registration.scope, { ignoreVary: true })) ?? Response.error() }
    }))
    return
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreVary: true })
    if (hit) return hit
    const fresh = await fetch(e.request)
    if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()))
    return fresh
  }))
})
