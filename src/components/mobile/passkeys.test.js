import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { restoreVaultSession, serializeVaultSession } from '../../security/vaultLifecycle.js'
import { biometricError } from './androidBiometrics'
import {
  deviceUnlockAvailability,
  deviceUnlockError,
  enableDeviceUnlock,
  unlockWithDevice,
  revokeRestoredDeviceAccess,
  hasDeviceUnlock,
} from './deviceUnlock'
import {
  readAutoLockMinutes,
  saveAutoLockMinutes,
  recordTabActivity,
  resumeActivityTime,
} from './sessionTimeout'
import { recordBackup, readLastBackup, readBackupSize } from './backupReminder'

const vaultId = crypto.randomUUID()
const vault = {
  id: vaultId,
  version: 1,
  passwordEnvelope: { wrappedKey: { vaultId } },
  recovery: { salt: 'test', wrappedKey: { kind: 'recovery', vaultId } },
}
const stored = new Map()
const credentials = { create: vi.fn(), get: vi.fn() }
const key = crypto.getRandomValues(new Uint8Array(32))
class Credential {
  rawId = new Uint8Array([41, 42]).buffer
  constructor(prf) {
    this.prf = prf
  }
  getClientExtensionResults() {
    return { prf: this.prf }
  }
}
const support = {
  getClientCapabilities: vi.fn(),
  isUserVerifyingPlatformAuthenticatorAvailable: vi.fn(),
}
beforeEach(() => {
  vi.resetAllMocks()
  stored.clear()
  vi.stubGlobal('window', { isSecureContext: true, PublicKeyCredential: support })
  vi.stubGlobal('PublicKeyCredential', Credential)
  vi.stubGlobal('navigator', { credentials })
  vi.stubGlobal('localStorage', {
    getItem: (id) => stored.get(id),
    setItem: (id, value) => stored.set(id, value),
    removeItem: (id) => stored.delete(id),
  })
  credentials.create.mockResolvedValue(new Credential({ enabled: true }))
  credentials.get.mockImplementation(
    async () => new Credential({ results: { first: key.slice().buffer } }),
  )
})
afterEach(() => vi.unstubAllGlobals())

async function open() {
  const material = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')
  return restoreVaultSession(vault, material)
}
test('restore clears a saved passkey even if its provider is temporarily unavailable', async () => {
  const current = await open()
  await enableDeviceUnlock(current)
  current.lock()
  expect(stored.size).toBe(1)
  window.PublicKeyCredential = undefined
  expect(await revokeRestoredDeviceAccess(vaultId)).toBe(true)
  expect(stored.size).toBe(0)
})

test('passkey enrollment requires verification and reopens the same sealed session', async () => {
  const current = await open()
  const serialized = await serializeVaultSession(current)
  await enableDeviceUnlock(current)
  current.lock()
  expect(hasDeviceUnlock(vaultId)).toBe(true)
  expect([...stored.values()][0]).not.toContain(serialized)
  expect(
    credentials.create.mock.calls[0][0].publicKey.authenticatorSelection.userVerification,
  ).toBe('required')
  const reopened = await unlockWithDevice(vault)
  expect(await serializeVaultSession(reopened)).toBe(serialized)
  expect(credentials.get).toHaveBeenCalledTimes(2)
  const request = credentials.get.mock.calls[1][0].publicKey
  expect(request.userVerification).toBe('required')
  expect([...request.allowCredentials[0].id]).toEqual([41, 42])
  expect(new TextDecoder().decode(request.extensions.prf.eval.first)).toContain(vaultId)
  expect(await revokeRestoredDeviceAccess(vaultId)).toBe(true)
  expect(hasDeviceUnlock(vaultId)).toBe(false)
  await expect(unlockWithDevice(vault)).rejects.toThrow('Unknown credential')
})
test('incompatible authenticators and unavailable storage leave no registration', async () => {
  const current = await open()
  credentials.create
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(new Credential({ enabled: false }))
  credentials.get.mockResolvedValueOnce(null).mockResolvedValueOnce(new Credential({}))
  for (const message of [
    'No device credential',
    'PRF unavailable',
    'Verification cancelled',
    'PRF unavailable',
  ]) {
    await expect(enableDeviceUnlock(current)).rejects.toThrow(message)
    expect(stored.size).toBe(0)
  }
  current.lock()
  await expect(enableDeviceUnlock(current)).rejects.toThrow('Vault locked')
  expect(stored.size).toBe(0)
})
test('capability hints distinguish provider support, missing lock and older devices', async () => {
  support.getClientCapabilities.mockResolvedValueOnce({ 'extension:prf': false })
  expect(await deviceUnlockAvailability()).toContain('PRF')
  support.isUserVerifyingPlatformAuthenticatorAvailable
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true)
  expect(await deviceUnlockAvailability()).toContain('screen lock')
  expect(await deviceUnlockAvailability()).toBe('')
  support.getClientCapabilities.mockRejectedValueOnce(Error('unsupported'))
  expect(await deviceUnlockAvailability()).toBe('')
  window.isSecureContext = false
  expect(await deviceUnlockAvailability()).toContain('secure browser')
})
test.each([
  ['AbortError', 'cancelled'],
  ['NotAllowedError', 'cancelled'],
  ['NotSupportedError', 'compatible'],
  ['SecurityError', 'secure address'],
  ['InvalidStateError', 'already exists'],
  ['QuotaExceededError', 'space'],
  ['Unknown', 'password'],
])('passkey failure %s explains a fallback', (name, copy) => {
  expect(deviceUnlockError(Object.assign(Error(), { name }))).toContain(copy)
  expect(deviceUnlockError(Error('PRF unavailable'))).toContain('supports PRF')
})
test.each([
  ['unsupported', 'sensor'],
  ['not_enrolled', 'fingerprint'],
  ['update_required', 'security update'],
  ['busy', 'current'],
  ['remove_failed', 'remove'],
  ['unknown', 'unavailable'],
])('native failure %s has specific guidance', (code, copy) => {
  expect(biometricError({ code })).toContain(copy)
})
test('blocked browser storage requires authentication on resume and tolerates optional metadata failures', () => {
  vi.stubGlobal('localStorage', undefined)
  vi.stubGlobal('sessionStorage', undefined)
  recordTabActivity(vaultId, Date.now())
  saveAutoLockMinutes(10)
  expect(readAutoLockMinutes()).toBe(5)
  expect(resumeActivityTime(vaultId)).toBeUndefined()
  expect(hasDeviceUnlock(vaultId)).toBe(false)
  recordBackup(vaultId, '2026-01-01', 124)
  expect(readLastBackup(vaultId)).toBeNull()
  expect(readBackupSize(vaultId)).toBeNull()
})
