// Cache only this app's static files. Never cache visit URLs, records or other Pages apps.
const root = self.registration.scope
const prefix = 'rig-note:' + root + ':'
const cacheName = prefix + '2'
const files = ['index.html', 'style.css', 'app.js', 'rig.js', 'diagram.js', 'notes.js', 'mark.svg']
const assets = new Set(files.map((file) => new URL(file, root).href))

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  const resource = url.href === root ? new URL('index.html', root).href : url.href
  if (!assets.has(resource)) return
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request)
        if (response.ok || response.status < 500) return response
      } catch {
        // A connection can disappear before the browser reports being offline.
      }
      return (await caches.match(resource, { cacheName })) || Response.error()
    })(),
  )
})
