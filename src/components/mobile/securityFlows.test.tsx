// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { act, render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { VaultSession } from '../../security/vaultLifecycle'
import { DeviceUnlockSettings } from './DeviceUnlockSettings'
import { MobileBackup } from './MobileBackup'
import { loadRestoredData, resetVault, subscribeToReset } from './resetVault'

const api = vi.hoisted(() => ({
  loadVaultDescriptor: vi.fn(),
  loadEncryptedAppData: vi.fn(),
  parseEncryptedBackup: vi.fn(),
  verifyEncryptedBackup: vi.fn(),
  restoreEncryptedBackup: vi.fn(),
  exportEncryptedBackup: vi.fn(),
  eraseVault: vi.fn(),
  unlockVault: vi.fn(),
  unlockVaultWithRecoveryKey: vi.fn(),
  revokeRestoredDeviceAccess: vi.fn(),
  deviceUnlockAvailability: vi.fn(),
  enableDeviceUnlock: vi.fn(),
  disableDeviceUnlock: vi.fn(),
  hasDeviceUnlock: vi.fn(),
  deviceUnlockError: () => 'Verification failed',
  confirm: vi.fn(),
  onRestored: vi.fn(),
}))
vi.mock('./mobileDatabase', () => api)
vi.mock('../../security/vaultLifecycle', () => api)
vi.mock('./deviceUnlock', () => api)
vi.mock('./useConfirmation', () => ({ useConfirmation: () => api.confirm }))
const session = { vaultId: 'local', isUnlocked: true } as VaultSession
const imported = { lock: vi.fn() }
const descriptor = { id: 'incoming' }
beforeEach(() => {
  vi.resetAllMocks()
  sessionStorage.clear()
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  api.hasDeviceUnlock.mockReturnValue(false)
  api.deviceUnlockAvailability.mockResolvedValue('')
  api.loadVaultDescriptor.mockResolvedValue({ id: 'local' })
  api.parseEncryptedBackup.mockReturnValue({ vault: descriptor, formatVersion: 1, records: [{}] })
  api.unlockVault.mockResolvedValue(imported)
  api.unlockVaultWithRecoveryKey.mockResolvedValue(imported)
  api.verifyEncryptedBackup.mockResolvedValue({
    summary: { profiles: 1, cards: 2, forms: 0, files: 1, hasInventory: true },
    restore: api.restoreEncryptedBackup,
  })
  api.restoreEncryptedBackup.mockResolvedValue(descriptor)
  api.revokeRestoredDeviceAccess.mockResolvedValue(true)
  api.confirm.mockResolvedValue(true)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('device unlock verifies the active vault and password and handles retry and disable', async () => {
  const user = userEvent.setup()
  render(<DeviceUnlockSettings session={session} />)
  const toggle = screen.getByRole<HTMLInputElement>('switch')
  await waitFor(() => expect(toggle.disabled).toBe(false))
  await user.click(toggle)
  const submit = async () => {
    await user.type(screen.getByLabelText('Vault password'), 'sample')
    await user.click(screen.getByText('Set up device unlock'))
  }
  api.loadVaultDescriptor.mockResolvedValueOnce({ id: 'changed' })
  await submit()
  expect(screen.getByRole('alert').textContent).toContain('vault changed')
  api.unlockVault.mockRejectedValueOnce(Error())
  await submit()
  expect(screen.getByRole('alert').textContent).toContain('verify')
  expect(api.enableDeviceUnlock).not.toHaveBeenCalled()
  api.enableDeviceUnlock.mockRejectedValueOnce(Error())
  await submit()
  expect(screen.getByRole('alert').textContent).toContain('failed')
  await submit()
  expect(imported.lock).toHaveBeenCalledTimes(2)
  expect(toggle.checked).toBe(true)
  api.disableDeviceUnlock.mockRejectedValueOnce(Error())
  await user.click(toggle)
  expect(toggle.checked).toBe(true)
  await user.click(toggle)
  expect(toggle.checked).toBe(false)
})

function showBackup() {
  render(<MobileBackup session={session} cards={[]} onRestored={api.onRestored} />)
  return (size = 23) =>
    fireEvent.change(screen.getByLabelText('Restore from backup'), {
      target: {
        files: [{ size, name: 'test.pfolio', lastModified: 0, text: async () => 'archive' }],
      },
    })
}
async function verify(recovery = false) {
  showBackup()()
  await screen.findByText('test.pfolio')
  if (recovery) fireEvent.click(screen.getByText('Recovery key'))
  fireEvent.change(screen.getByLabelText(recovery ? 'Backup recovery key' : 'Backup password'), {
    target: { value: recovery ? '  key  ' : 'password' },
  })
  fireEvent.click(screen.getByText('Verify backup'))
  await waitFor(() => expect(screen.queryByText('Checking…')).toBeNull())
}

async function restore(recovery = false) {
  await verify(recovery)
  if (!screen.queryByText('Restore this backup')) return
  if (recovery) {
    for (const label of ['New vault password', 'Confirm new password'])
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'A new password' } })
  }
  fireEvent.click(screen.getByText('Restore this backup'))
  await waitFor(() => expect(screen.queryByText('Restoring…')).toBeNull())
}

test('verification alone leaves active sessions and device unlock intact', async () => {
  await verify()
  expect(screen.getByRole('status').textContent).toContain('Backup verified')
  fireEvent.click(screen.getByText('Done'))
  expect(imported.lock).toHaveBeenCalledOnce()
  expect(api.confirm).not.toHaveBeenCalled()
  expect(api.restoreEncryptedBackup).not.toHaveBeenCalled()
  expect(api.revokeRestoredDeviceAccess).not.toHaveBeenCalled()
})

test('failed verification discards the key before offering replacement', async () => {
  api.verifyEncryptedBackup.mockRejectedValueOnce(Error())
  await verify()
  expect(imported.lock).toHaveBeenCalledOnce()
  expect(screen.queryByText('Restore this backup')).toBeNull()
  expect(api.confirm).not.toHaveBeenCalled()
})

test('an older backup shows limited checks and closes when leaving Settings', async () => {
  api.verifyEncryptedBackup.mockResolvedValueOnce({ summary: { hasInventory: false } })
  await verify()
  expect(screen.getByRole('status').textContent).toContain('Missing records')
  cleanup()
  expect(imported.lock).toHaveBeenCalledOnce()
})
test('an idle preview expires and releases the temporary session', async () => {
  const timers = vi.spyOn(window, 'setTimeout')
  try {
    await verify()
    const expire = timers.mock.calls.find(([, delay]) => delay === 120_000)?.[0]
    if (typeof expire !== 'function') throw Error('No preview expiry timer')
    act(() => {
      expire()
    })
    expect(imported.lock).toHaveBeenCalledOnce()
    expect(screen.queryByText('Restore this backup')).toBeNull()
    expect(screen.getByRole('alert').textContent).toContain('expired')
  } finally {
    timers.mockRestore()
  }
})

test('oversize and invalid archives never offer restore', async () => {
  const select = showBackup()
  select(250 * 1024 * 1024 + 1)
  expect(screen.getByRole('alert').textContent).toContain('250 MB')
  expect(api.parseEncryptedBackup).not.toHaveBeenCalled()
  api.parseEncryptedBackup.mockImplementationOnce(() => {
    throw Error()
  })
  select()
  expect((await screen.findByRole('alert')).textContent).toContain('not a supported')
  expect(screen.queryByText('Verify backup')).toBeNull()
})
test('cancelling replacement locks the temporary session without revoking current access', async () => {
  sessionStorage.setItem('pocket-folio-session:local', 'current')
  api.confirm.mockResolvedValue(false)
  await restore()
  expect(imported.lock).toHaveBeenCalledOnce()
  expect(api.restoreEncryptedBackup).not.toHaveBeenCalled()
  expect(api.revokeRestoredDeviceAccess).not.toHaveBeenCalled()
  expect(sessionStorage.getItem('pocket-folio-session:local')).toBe('current')
})
test('invalid password never reaches destructive confirmation', async () => {
  api.unlockVault.mockRejectedValue(Error())
  await restore()
  expect(api.confirm).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toContain('not replaced')
})
test('recovery trims the key and revokes both local and imported access only after replacement', async () => {
  sessionStorage.setItem('pocket-folio-session:local', 'current')
  sessionStorage.setItem('pocket-folio-activity:local', '123')
  sessionStorage.setItem('other', 'preserved')
  await restore(true)
  expect(Object.keys(sessionStorage)).toEqual(['other'])
  expect(api.unlockVaultWithRecoveryKey).toHaveBeenCalledWith(descriptor, 'key')
  expect(api.restoreEncryptedBackup).toHaveBeenCalledWith(session, 'A new password')
  expect(api.verifyEncryptedBackup).toHaveBeenCalledWith('archive', imported)
  expect(api.revokeRestoredDeviceAccess.mock.calls.map(([id]) => id).sort()).toEqual([
    'incoming',
    'local',
  ])
  expect(api.onRestored).toHaveBeenCalledWith(descriptor, imported)
  expect(screen.getByRole('status').textContent).toContain('successfully')
})
test('a failed credential cleanup warns after a committed import', async () => {
  api.revokeRestoredDeviceAccess.mockRejectedValueOnce(Error())
  await restore()
  expect(screen.getByRole('alert').textContent).toContain('key cleanup failed')
})
test.each([false, true])(
  'quota error reports the correct restore state when committed=%s',
  async (committed) => {
    const operation = committed ? api.onRestored : api.restoreEncryptedBackup
    operation.mockRejectedValue(new DOMException('full', 'QuotaExceededError'))
    await restore()
    expect(imported.lock).toHaveBeenCalledOnce()
    expect(screen.getByRole('alert').textContent).toContain(
      committed ? 'was restored' : 'not imported',
    )
    expect(api.revokeRestoredDeviceAccess).toHaveBeenCalledTimes(committed ? 2 : 0)
  },
)
test.each(['success', 'locked', 'failed'])('restored session handoff when %s', async (state) => {
  const reload = vi.fn()
  vi.stubGlobal('window', { location: { reload } })
  const previous = { isUnlocked: true, lock: vi.fn() } as unknown as VaultSession
  const incoming = { lock: vi.fn() } as unknown as VaultSession
  const data = { wallets: [] }
  api.loadEncryptedAppData.mockResolvedValue(data)
  if (state === 'failed') api.loadEncryptedAppData.mockRejectedValue(Error('read failed'))
  const result = loadRestoredData(previous, incoming, () => state === 'locked')
  if (state === 'failed') await expect(result).rejects.toThrow('read failed')
  else expect(await result).toBe(state === 'success' ? data : undefined)
  expect(previous.lock).toHaveBeenCalledOnce()
  expect(reload).toHaveBeenCalledTimes(state === 'success' ? 0 : 1)
  expect(incoming.lock).toHaveBeenCalledTimes(state === 'success' ? 0 : 1)
})

test('a restore notification locks other tabs without erasing preferences', () => {
  const reload = vi.fn()
  const close = vi.fn()
  const listener = { onmessage: vi.fn(), close }
  vi.stubGlobal(
    'BroadcastChannel',
    class {
      constructor() {
        return listener
      }
    },
  )
  vi.stubGlobal('window', { BroadcastChannel, location: { reload }, localStorage, sessionStorage })
  sessionStorage.setItem('pocket-folio-session:old', 'active')
  localStorage.setItem('pocket-folio-theme', 'dark')
  const unsubscribe = subscribeToReset()
  try {
    listener.onmessage({ data: 'unrelated' })
    expect(reload).not.toHaveBeenCalled()
    listener.onmessage({ data: 'restored' })
    expect(reload).toHaveBeenCalledOnce()
    expect(sessionStorage.getItem('pocket-folio-session:old')).toBeNull()
    expect(localStorage.getItem('pocket-folio-theme')).toBe('dark')
    listener.onmessage({ data: 'reset' })
    expect(localStorage.getItem('pocket-folio-theme')).toBeNull()
  } finally {
    unsubscribe?.()
  }
  expect(close).toHaveBeenCalledOnce()
})

test('reset rechecks identity and credentials, waits for pending writes and removes only app preferences', async () => {
  const reload = vi.fn()
  const storage = { 'pocket-folio-theme': 'dark', other: 'keep', removeItem: vi.fn() }
  vi.stubGlobal('window', { location: { reload }, localStorage: storage, sessionStorage: storage })
  api.loadVaultDescriptor.mockResolvedValueOnce(null)
  await expect(resetVault(session, 'sample', Promise.resolve())).rejects.toThrow('changed')
  api.unlockVault.mockRejectedValueOnce(Error())
  await expect(resetVault(session, 'sample', Promise.resolve())).rejects.toThrow('password')
  expect(api.eraseVault).not.toHaveBeenCalled()
  api.hasDeviceUnlock.mockReturnValue(true)
  await resetVault(session, 'sample', Promise.reject(Error('full')))
  expect(api.disableDeviceUnlock).toHaveBeenCalledWith('local')
  expect(api.eraseVault).toHaveBeenCalledOnce()
  expect(storage.removeItem).toHaveBeenCalledWith('pocket-folio-theme')
  expect(storage.removeItem).not.toHaveBeenCalledWith('other')
  expect(reload).toHaveBeenCalledOnce()
})
