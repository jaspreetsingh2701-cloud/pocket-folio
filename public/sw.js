self.importScripts('/offline-assets.js')

const prefix = 'pocket-folio-shell-'
const build = self.offlineBuild
const cacheName = build && prefix + build.id

self.addEventListener('install', (event) => {
  event.waitUntil(install())
})

async function install() {
  if (build) {
    const cache = await caches.open(cacheName)
    // Install atomically. An interrupted download must leave the previous build usable.
    await cache.addAll(build.files.map((file) => new Request('/' + file, { cache: 'reload' })))
  }
  await self.skipWaiting()
}

self.addEventListener('activate', (event) => {
  event.waitUntil(activate())
})

async function activate() {
  const keys = await caches.keys()
  await Promise.all(
    keys
      .filter((key) => key.startsWith(prefix) && key !== cacheName)
      .map((key) => caches.delete(key)),
  )
  await self.clients.claim()
  // Retire older development workers so edits are served directly by Vite.
  if (!build) await self.registration.unregister()
}

const scanner = build?.scanner ?? []
if (build) {
  const files = new Set([...build.files, ...scanner].map((file) => '/' + file))
  // Scanner resources can finish in the background. Never block activation or app launch on them.
  let download
  self.addEventListener('message', (event) => {
    if (event.data?.type !== 'prepare-scanner') return
    // Share concurrent checks, then recheck on the next launch after possible cache eviction.
    download ??= cacheScanner()
      .catch(() => false)
      .finally(() => {
        download = undefined
      })
    event.waitUntil(
      download.then((ready) =>
        event.source?.postMessage({ type: 'scanner-status', id: build.id, ready }),
      ),
    )
  })
  self.addEventListener('fetch', (event) => {
    const { request } = event
    const url = new URL(request.url)
    if (request.method !== 'GET' || url.origin !== self.location.origin) return
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    if (!files.has(path)) return
    event.respondWith(serve(request, path))
  })
}

async function cacheScanner() {
  const cache = await caches.open(cacheName)
  const missing = []
  for (const file of scanner) {
    const path = '/' + file
    if (!(await cache.match(path))) missing.push(path)
  }
  if (missing.length) await cache.addAll(missing)
  return true
}

async function serve(request, path) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(path)
  return cached ?? fetch(request)
}
