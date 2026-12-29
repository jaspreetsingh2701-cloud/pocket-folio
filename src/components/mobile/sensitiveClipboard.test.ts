// @vitest-environment jsdom
import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createSensitiveClipboard } from './sensitiveClipboard'

const readText = vi.fn<() => Promise<string>>()
const writeText = vi.fn<(text: string) => Promise<void>>()
const warning = vi.fn()
let clipboard: ReturnType<typeof createSensitiveClipboard>
let stop: () => void
let focused: boolean

beforeEach(() => {
  vi.useFakeTimers()
  vi.resetAllMocks()
  vi.stubGlobal('crypto', webcrypto)
  vi.stubGlobal('navigator', { clipboard: { readText, writeText } })
  focused = true
  vi.spyOn(document, 'hasFocus').mockImplementation(() => focused)
  writeText.mockResolvedValue(undefined)
  readText.mockResolvedValue('Test answer')
  clipboard = createSensitiveClipboard(warning)
  stop = clipboard.listen()
})

afterEach(() => {
  stop()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

test('Off does not read the clipboard, even when locking', async () => {
  await clipboard.write('Test answer', 0)
  clipboard.lock()
  await vi.advanceTimersByTimeAsync(130000)
  expect(readText).not.toHaveBeenCalled()
  expect(writeText).toHaveBeenCalledTimes(1)
})

test('a new copy replaces the old deadline and focus does not extend it', async () => {
  await clipboard.write('First', 15)
  await vi.advanceTimersByTimeAsync(10000)
  await clipboard.write('Test answer', 30)
  await vi.advanceTimersByTimeAsync(10000)
  window.dispatchEvent(new Event('focus'))
  await vi.advanceTimersByTimeAsync(19999)
  expect(readText).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith(''))
  expect(readText).toHaveBeenCalledTimes(1)
})

test('a failed second copy leaves the first eligible for clearing on lock', async () => {
  await clipboard.write('Test answer', 60)
  writeText.mockRejectedValueOnce(new Error('Denied'))
  await expect(clipboard.write('Failed', 15)).rejects.toThrow()
  clipboard.lock()
  await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith(''))
  await vi.advanceTimersByTimeAsync(60000)
  expect(readText).toHaveBeenCalledTimes(1)
})

test('copying twice while a write is pending does not race the first write', async () => {
  const first = clipboard.write('Test answer', 30)
  await expect(clipboard.write('Second', 30)).rejects.toThrow('Copy in progress')
  await first
  expect(writeText).toHaveBeenCalledTimes(1)
})

test('a failed ownership check warns without clearing arbitrary text', async () => {
  vi.stubGlobal('crypto', {})
  await clipboard.write('Test answer', 30)
  expect(warning).toHaveBeenCalledTimes(1)
  clipboard.lock()
  expect(writeText.mock.calls).toEqual([['Test answer']])
  expect(readText).not.toHaveBeenCalled()
})

test('an expired copy is checked once when the window regains focus', async () => {
  await clipboard.write('Test answer', 15)
  focused = false
  await vi.advanceTimersByTimeAsync(16000)
  expect(readText).not.toHaveBeenCalled()
  focused = true
  window.dispatchEvent(new Event('focus'))
  document.dispatchEvent(new Event('visibilitychange'))
  await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith(''))
  expect(readText).toHaveBeenCalledTimes(1)
})

test('locking while the write is pending still clears the finished copy', async () => {
  const first = clipboard.write('Test answer', 120)
  clipboard.lock()
  await first
  await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith(''))
})

test('a delayed read cannot erase a newer copy', async () => {
  let resolveRead!: (text: string) => void
  readText.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveRead = resolve
    }),
  )
  await clipboard.write('Test answer', 30)
  clipboard.lock()
  expect(readText).toHaveBeenCalledTimes(1)
  await clipboard.write('New answer', 15)
  resolveRead('Test answer')
  await vi.advanceTimersByTimeAsync(15000)
  await vi.waitFor(() => expect(readText).toHaveBeenCalledTimes(2))
  expect(writeText.mock.calls).toEqual([['Test answer'], ['New answer']])
})

test.each(['read', 'clear'])(
  'a denied %s warns once and never retries on every focus',
  async (stage) => {
    await clipboard.write('Test answer', 15)
    if (stage === 'read') readText.mockRejectedValueOnce(new Error('Denied'))
    else writeText.mockRejectedValueOnce(new Error('Denied'))
    clipboard.lock()
    await vi.waitFor(() => expect(warning).toHaveBeenCalledTimes(1))
    window.dispatchEvent(new Event('focus'))
    await vi.advanceTimersByTimeAsync(20000)
    expect(readText).toHaveBeenCalledTimes(1)
  },
)

test('unavailable clipboard reads warn without turning a successful copy into a failure', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  await clipboard.write('Test answer', 15)
  expect(warning).toHaveBeenCalledTimes(1)
  expect(writeText).toHaveBeenCalledWith('Test answer')
})
