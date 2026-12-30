import { afterEach, expect, it, vi } from 'vitest'
import { listen } from './speech'

const plugin = vi.hoisted(() => ({ listen: vi.fn(), cancel: vi.fn(async () => {}) }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
  registerPlugin: () => plugin,
}))

afterEach(() => vi.clearAllMocks())

it('passes only the locale to Android and ignores late callbacks after closing', async () => {
  let finish!: (value: { text: string }) => void
  plugin.listen.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const text = vi.fn()
  const error = vi.fn()
  const stop = listen('hi', text, error)
  expect(plugin.listen).toHaveBeenCalledWith({ language: 'hi-IN' })
  stop()
  finish({ text: 'private' })
  await Promise.resolve()
  expect(plugin.cancel).toHaveBeenCalledOnce()
  expect(text).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
})
it('returns the final Android transcript for review', async () => {
  plugin.listen.mockResolvedValueOnce({ text: ' find Dubai travel ' })
  const text = vi.fn()
  listen('en', text, vi.fn())
  await vi.waitFor(() => expect(text).toHaveBeenCalledWith('find Dubai travel'))
  expect(plugin.listen).toHaveBeenCalledWith({ language: 'en-IN' })
})
it.each(['retry', 'denied', 'unavailable'])(
  'handles Android %s without invoking web speech',
  async (code) => {
    plugin.listen.mockRejectedValueOnce({ code })
    const error = vi.fn()
    listen('hi', vi.fn(), error)
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith(code))
  },
)
