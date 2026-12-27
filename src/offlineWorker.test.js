import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'
import { runInNewContext } from 'node:vm'

const worker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

test('the Pocket Vault install preserves the existing app identity and ships the declared icons', () => {
  const readAsset = (path) => readFileSync(new URL('../public/' + path, import.meta.url))
  const manifest = JSON.parse(readAsset('manifest.webmanifest').toString())
  assert.equal(manifest.id, '/')
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.name, 'Pocket Vault')
  assert.equal(manifest.short_name, manifest.name)
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'))
  for (const icon of manifest.icons) {
    const bytes = readAsset(icon.src)
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
    assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.sizes)
  }
})

test('an interrupted scanner download leaves the wallet usable offline and can be retried', async () => {
  const listeners = {}
  const files = new Set()
  const origin = 'http://localhost:5173'
  const scanner = '/assets/ocr-test/eng.traineddata.gz'
  let connected = false
  const cache = {
    async addAll(requests) {
      const paths = requests.map((request) => (typeof request === 'string' ? request : request.url))
      if (!connected && paths.includes(scanner)) throw new Error('Download interrupted')
      paths.forEach((path) => files.add(path))
    },
    async match(path) {
      return files.has(path) ? path : undefined
    },
  }
  const self = {
    offlineBuild: {
      id: 'test',
      files: ['index.html', 'assets/app.js'],
      scanner: [scanner.slice(1)],
    },
    location: { origin },
    importScripts() {},
    skipWaiting() {},
    clients: { claim() {} },
    addEventListener(type, handler) {
      listeners[type] = handler
    },
  }
  runInNewContext(worker, {
    self,
    URL,
    Request: class {
      constructor(url) {
        this.url = url
      }
    },
    caches: { open: async () => cache, keys: async () => [] },
  })
  function dispatch(type, event = {}) {
    let work
    const capture = (promise) => {
      work = promise
    }
    listeners[type]({ ...event, waitUntil: capture, respondWith: capture })
    return work
  }
  const statuses = []
  const prepare = () =>
    dispatch('message', {
      data: { type: 'prepare-scanner' },
      source: { postMessage: (message) => statuses.push(message.ready) },
    })
  const navigate = (path) => dispatch('fetch', { request: { method: 'GET', url: origin + path } })

  await dispatch('install')
  await dispatch('activate')
  assert.deepEqual([...files], ['/index.html', '/assets/app.js'])
  await prepare()
  assert.deepEqual(statuses, [false])
  assert.equal(await navigate('/'), '/index.html')
  assert.equal(await navigate('/assets/app.js'), '/assets/app.js')
  assert.equal(navigate('/refresh.html'), undefined)

  connected = true
  await prepare()
  assert.deepEqual(statuses, [false, true])
  assert.equal(await navigate(scanner), scanner)

  files.delete(scanner)
  connected = false
  await prepare()
  assert.equal(statuses.at(-1), false)
  connected = true
  await prepare()
  assert.equal(await navigate(scanner), scanner)
})
