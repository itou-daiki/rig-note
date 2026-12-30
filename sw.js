// Cache only this app's static files. Never cache visit URLs, records or other Pages apps.
const root = self.registration.scope
const prefix = 'rig-note:' + root + ':'
const cacheName = prefix + '7'
const dbName = (name) => name + ':static-files'
const files = [
  'index.html', 'style.css', 'app.js', 'rig.js', 'diagram.js', 'notes.js', 'mark.svg',
  'dit-lab.svg', 'dit-chrome.css', 'dit-theme.js',
]
const assets = new Set(files.map((file) => new URL(file, root).href))

// Some persistent browser profiles resolve cache.addAll without retaining any entries.
// Store a single version of the public shell separately when read-back fails.
function backupShell(data) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(dbName(cacheName))
    open.onupgradeneeded = () => open.result.createObjectStore('static')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('static', data ? 'readwrite' : 'readonly')
      const store = tx.objectStore('static')
      const request = data ? store.put(data, 'files') : store.get('files')
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}
async function cached(url) {
  try {
    return await caches.match(url, { cacheName })
  } catch {
    return undefined
  }
}
async function complete() {
  if ((await Promise.all([...assets].map(cached))).every((response) => response?.ok)) return true
  const copy = await backupShell()
  return [...assets].every((url) => copy?.[url]?.body.byteLength)
}
async function install() {
  const requests = [...assets].map((url) => new Request(url, { cache: 'reload' }))
  try {
    const cache = await caches.open(cacheName)
    await cache.addAll(requests)
    if (await complete()) return
  } catch {
    // The fallback below also verifies all responses before committing any of them.
  }
  const copy = {}
  await Promise.all(requests.map(async (req) => {
    const response = await fetch(req)
    if (!response.ok || response.redirected) throw Error('Static file unavailable')
    copy[req.url] = { body: await response.arrayBuffer(), type: response.headers.get('Content-Type') }
  }))
  await backupShell(copy)
  if (!(await complete())) throw Error('Offline copy unavailable')
}
self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('message', (event) => {
  if (event.data !== 'rig-note:ready' || !event.ports[0]) return
  event.waitUntil(complete().catch(() => false).then((ready) => event.ports[0].postMessage(ready)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys().catch(() => [])) {
        if (name.startsWith(prefix) && name !== cacheName) {
          await caches.delete(name)
          if (self.indexedDB) indexedDB.deleteDatabase(dbName(name))
        }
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
      const response = await cached(resource)
      if (response) return response
      const file = (await backupShell())?.[resource]
      return file ? new Response(file.body, { headers: { 'Content-Type': file.type } }) : Response.error()
    })(),
  )
})
