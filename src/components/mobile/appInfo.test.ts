import { afterEach, expect, test, vi } from 'vitest'
import { checkWebUpdate } from './appInfo'

const local = {
  version: '1.0.0',
  build: 17,
  id: 'one',
  builtAt: '2026-01-01T00:00:00Z',
  channel: 'internal',
} as const

afterEach(() => vi.unstubAllGlobals())

function serve(metadata: unknown, status = 200) {
  const fetch = vi.fn().mockResolvedValue(Response.json(metadata, { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('rebuilding the same version checks the worker without reloading open vaults', async () => {
  const fetch = serve({ ...local, id: 'two', builtAt: '2026-01-02T00:00:00Z' })
  const update = vi.fn()
  const getRegistration = vi.fn().mockResolvedValue({ update })
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })
  expect(await checkWebUpdate(local)).toContain('update is available')
  expect(fetch).toHaveBeenCalledWith(
    '/version.json',
    expect.objectContaining({
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
    }),
  )
  expect(update).toHaveBeenCalledOnce()
})

test('an older deployment is not offered as an upgrade', async () => {
  serve({ ...local, id: 'old', build: 16 })
  expect(await checkWebUpdate(local)).toContain('older build')
})

test('failed and malformed checks never report the app as current', async () => {
  serve(local, 503)
  await expect(checkWebUpdate(local)).rejects.toThrow(/unavailable/)
  serve({ ...local, build: '17' })
  await expect(checkWebUpdate(local)).rejects.toThrow(/Invalid/)
})
