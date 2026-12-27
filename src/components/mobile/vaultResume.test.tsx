// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { VaultAccess } from './VaultAccess'
import { useAnswerCopy } from './useAnswerCopy'

const api = vi.hoisted(() => ({
  loadVaultDescriptor: vi.fn(),
  restoreVaultSession: vi.fn(),
  createVaultSetup: vi.fn(),
  finishLaunch: vi.fn(),
}))
vi.mock('./mobileDatabase', () => api)
vi.mock('../../security/vaultLifecycle', () => api)
vi.mock('../../launch', () => api)
const id = 'fixture'
const sessionKey = 'pocket-folio-session:' + id
const unlock = vi.fn()
beforeEach(() => {
  vi.resetAllMocks()
  api.loadVaultDescriptor.mockResolvedValue({ id })
  sessionStorage.setItem(sessionKey, 'temporary')
  sessionStorage.setItem('pocket-folio-activity:' + id, String(Date.now()))
})
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
test('unreadable storage offers retry without starting a new vault', async () => {
  api.loadVaultDescriptor.mockRejectedValue(Error('blocked'))
  render(<VaultAccess onUnlocked={unlock} />)
  expect((await screen.findByRole('alert')).textContent).toContain('open local storage')
  expect(unlock).not.toHaveBeenCalled()
})
test('a stalled vault lookup releases the splash and shows recovery guidance', async () => {
  vi.useFakeTimers()
  api.loadVaultDescriptor.mockReturnValue(new Promise(() => {}))
  render(<VaultAccess onUnlocked={unlock} />)
  await act(() => vi.advanceTimersByTimeAsync(12000))
  expect(screen.getByText('Still opening your vault')).toBeTruthy()
  expect(api.finishLaunch).toHaveBeenCalled()
})
test.each([true, false])(
  'tab resume discards the saved key on failure (restore error %s)',
  async (fails) => {
    if (fails) api.restoreVaultSession.mockRejectedValue(Error())
    else api.restoreVaultSession.mockResolvedValue({ lock: vi.fn() })
    unlock.mockResolvedValue(false)
    render(<VaultAccess onUnlocked={unlock} />)
    await screen.findByLabelText('Master password')
    expect(sessionStorage.getItem(sessionKey)).toBeNull()
    expect(unlock).toHaveBeenCalledTimes(fails ? 0 : 1)
  },
)
test('late resume after unmount locks the session instead of exposing it', async () => {
  let finish!: (value: unknown) => void
  api.restoreVaultSession.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve
    }),
  )
  const { unmount } = render(<VaultAccess onUnlocked={unlock} />)
  await waitFor(() => expect(api.restoreVaultSession).toHaveBeenCalled())
  unmount()
  const lock = vi.fn()
  finish({ lock })
  await waitFor(() => expect(lock).toHaveBeenCalledOnce())
  expect(unlock).not.toHaveBeenCalled()
})
test('copying a recovery key supports clipboard denial and retry', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  api.loadVaultDescriptor.mockResolvedValue(null)
  api.createVaultSetup.mockResolvedValue({ recoveryKey: 'example recovery key' })
  render(<VaultAccess onUnlocked={unlock} />)
  const input = await screen.findByLabelText<HTMLInputElement>('Master password')
  fireEvent.change(input, { target: { value: 'sample for testing' } })
  fireEvent.submit(input.form!)
  fireEvent.click(await screen.findByText('Copy recovery key'))
  await screen.findByText(/Clipboard access is unavailable/)
  fireEvent.click(screen.getByText('Copy recovery key'))
  await screen.findByText('Copied')
  expect(screen.queryByText(/Clipboard access is unavailable/)).toBeNull()
  expect(writeText).toHaveBeenCalledWith('example recovery key')
})

test.each(['Example\r\nSecond', 'new clipboard contents'])(
  'delayed clipboard cleanup respects edits and Windows newlines (%s)',
  async (value) => {
    vi.useFakeTimers()
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText, readText: async () => value } })
    const { result } = renderHook(() => useAnswerCopy(1))
    await act(async () => {
      await result.current.copyFields([
        { id: 'a', label: 'First', value: 'Example' },
        { id: 'b', label: 'Next', value: 'Second' },
      ])
    })
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(writeText.mock.calls.map(([s]) => s)).toEqual(
      value.startsWith('Example') ? ['Example\nSecond', ''] : ['Example\nSecond'],
    )
  },
)
