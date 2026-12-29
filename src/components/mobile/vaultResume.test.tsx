// @vitest-environment jsdom
import { webcrypto } from 'node:crypto'
import { act, cleanup, render, renderHook, screen, fireEvent } from '@testing-library/react'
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

function TestVaultAccess() {
  const { copyRecoveryKey } = useAnswerCopy(30)
  return <VaultAccess onUnlocked={unlock} copyRecoveryKey={copyRecoveryKey} />
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('crypto', webcrypto)
  api.loadVaultDescriptor.mockResolvedValue({ id })
  sessionStorage.setItem(sessionKey, 'temporary')
  sessionStorage.setItem('pocket-folio-activity:' + id, String(Date.now()))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
test('unreadable storage offers retry without starting a new vault', async () => {
  api.loadVaultDescriptor.mockRejectedValue(Error('blocked'))
  render(<TestVaultAccess />)
  expect((await screen.findByRole('alert')).textContent).toContain('open local storage')
  expect(unlock).not.toHaveBeenCalled()
})
test('a stalled vault lookup releases the splash and shows recovery guidance', async () => {
  vi.useFakeTimers()
  api.loadVaultDescriptor.mockReturnValue(new Promise(() => {}))
  render(<TestVaultAccess />)
  await act(() => vi.advanceTimersByTimeAsync(12000))
  expect(screen.getByText('Still opening your vault')).toBeTruthy()
  expect(api.finishLaunch).toHaveBeenCalled()
})
test('startup removes legacy keys and timestamps for all vaults without resuming', async () => {
  sessionStorage.setItem('pocket-folio-session:other', 'old')
  sessionStorage.setItem('unrelated', 'keep')
  render(<TestVaultAccess />)
  await screen.findByLabelText('Master password')
  expect(Object.keys(sessionStorage)).toEqual(['unrelated'])
  expect(api.restoreVaultSession).not.toHaveBeenCalled()
  expect(unlock).not.toHaveBeenCalled()
})

test('blocked session storage still requires fresh authentication', async () => {
  vi.stubGlobal('sessionStorage', undefined)
  render(<TestVaultAccess />)
  await screen.findByLabelText('Master password')
  expect(unlock).not.toHaveBeenCalled()
})

test('copying a recovery key supports clipboard denial and retry', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  api.loadVaultDescriptor.mockResolvedValue(null)
  api.createVaultSetup.mockResolvedValue({ recoveryKey: 'example recovery key' })
  render(<TestVaultAccess />)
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
    await vi.waitFor(() =>
      expect(writeText.mock.calls.map(([s]) => s)).toEqual(
        value.startsWith('Example') ? ['Example\nSecond', ''] : ['Example\nSecond'],
      ),
    )
  },
)
