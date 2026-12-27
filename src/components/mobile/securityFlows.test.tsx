// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { VaultSession } from '../../security/vaultLifecycle'
import { DeviceUnlockSettings } from './DeviceUnlockSettings'
import { MobileBackup } from './MobileBackup'
import { resetVault } from './resetVault'

const api = vi.hoisted(() => ({
  loadVaultDescriptor: vi.fn(),
  parseEncryptedBackup: vi.fn(),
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
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  api.deviceUnlockAvailability.mockResolvedValue('')
  api.loadVaultDescriptor.mockResolvedValue({ id: 'local' })
  api.parseEncryptedBackup.mockReturnValue({ vault: descriptor, formatVersion: 1, records: [{}] })
  api.unlockVault.mockResolvedValue(imported)
  api.unlockVaultWithRecoveryKey.mockResolvedValue(imported)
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
async function restore(recovery = false) {
  showBackup()()
  await screen.findByText('test.pfolio')
  if (recovery) fireEvent.click(screen.getByText('Recovery key'))
  fireEvent.change(screen.getByLabelText(recovery ? 'Backup recovery key' : 'Backup password'), {
    target: { value: recovery ? '  key  ' : 'password' },
  })
  fireEvent.click(screen.getByText('Unlock and restore backup'))
  await waitFor(() => expect(screen.queryByText('Restoring…')).toBeNull())
}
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
  expect(screen.queryByText('Unlock and restore backup')).toBeNull()
})
test('cancelling replacement locks the temporary session without revoking current access', async () => {
  api.confirm.mockResolvedValue(false)
  await restore()
  expect(imported.lock).toHaveBeenCalledOnce()
  expect(api.restoreEncryptedBackup).not.toHaveBeenCalled()
  expect(api.revokeRestoredDeviceAccess).not.toHaveBeenCalled()
})
test('invalid password never reaches destructive confirmation', async () => {
  api.unlockVault.mockRejectedValue(Error())
  await restore()
  expect(api.confirm).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toContain('not replaced')
})
test('recovery trims the key and revokes both local and imported access only after replacement', async () => {
  await restore(true)
  expect(api.unlockVaultWithRecoveryKey).toHaveBeenCalledWith(descriptor, 'key')
  expect(api.restoreEncryptedBackup).toHaveBeenCalledWith('archive', imported, 'local')
  expect(api.revokeRestoredDeviceAccess.mock.calls.map(([id]) => id)).toEqual(['local', 'incoming'])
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
