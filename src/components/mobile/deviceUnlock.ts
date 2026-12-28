import { decryptJson, encryptJson, type EncryptedRecord } from '../../security/crypto.js'
import {
  restoreVaultSession,
  serializeVaultSession,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle.js'
import {
  isAndroidApp,
  biometricAvailability,
  biometricError,
  biometricKey,
  enrollBiometrics,
  removeBiometrics,
  type BiometricEnvelope,
} from './androidBiometrics.ts'

interface Registration {
  credential: number[] | BiometricEnvelope
  sealed: EncryptedRecord
}
const keyFor = (id: string) =>
  (isAndroidApp ? 'pocket-folio-biometric:' : 'pocket-folio-passkey:') + id
const challenge = () => crypto.getRandomValues(new Uint8Array(32))

export function hasDeviceUnlock(id: string) {
  try {
    return (isAndroidApp || !!window.PublicKeyCredential) && !!localStorage.getItem(keyFor(id))
  } catch {
    return false
  }
}

export async function disableDeviceUnlock(id: string) {
  if (isAndroidApp && hasDeviceUnlock(id)) await removeBiometrics(id)
  localStorage.removeItem(keyFor(id))
}

// Restore has already committed. Drop the local envelope even if Android can't delete its key.
export async function revokeRestoredDeviceAccess(id: string) {
  // A temporarily unavailable passkey provider can still have a stored registration.
  try {
    await disableDeviceUnlock(id)
    return true
  } catch {
    localStorage.removeItem(keyFor(id))
    return false
  }
}

const unsupported =
  'This passkey provider cannot unlock the vault. Choose a provider that supports PRF or use your vault password.'

export function deviceUnlockError(error: unknown) {
  if (error instanceof Error && error.name === 'QuotaExceededError')
    return 'There is not enough space to save device unlock. Free some space and try again.'
  if (isAndroidApp) return biometricError(error)
  if (error instanceof Error) {
    if (error.message === 'PRF unavailable') return unsupported
    switch (error.name) {
      case 'AbortError':
      case 'NotAllowedError':
        return 'Verification was cancelled, timed out or blocked. Check your screen lock and try again.'
      case 'NotSupportedError':
        return 'This device cannot create a compatible passkey. Check your passkey provider and screen lock.'
      case 'SecurityError':
        return 'The browser blocked passkeys for this address. Open the vault at its original secure address.'
      case 'InvalidStateError':
        return 'A passkey already exists. Choose another compatible passkey or use your password.'
    }
  }
  return 'Device unlock could not finish. You can still use your vault password.'
}

export async function deviceUnlockAvailability() {
  if (isAndroidApp) return biometricAvailability()
  if (!window.isSecureContext || !window.PublicKeyCredential || !navigator.credentials?.create) {
    return 'Passkeys are unavailable here. Use a secure browser with a screen lock.'
  }
  const client = window.PublicKeyCredential as typeof PublicKeyCredential & {
    getClientCapabilities?: () => Promise<Record<string, boolean>>
  }
  try {
    const capabilities = await client.getClientCapabilities?.()
    if (capabilities?.['extension:prf'] === false)
      return 'This browser does not support passkeys with PRF. Update the browser or use your vault password.'
    if (
      client.isUserVerifyingPlatformAuthenticatorAvailable &&
      !(await client.isUserVerifyingPlatformAuthenticatorAvailable())
    ) {
      return 'No device authenticator is available. Enable a screen lock and a passkey provider, then reopen Security.'
    }
  } catch {
    // Older browsers may allow registration without exposing a capability check.
  }
  return ''
}

// Only a verified authenticator with PRF support can open this device's encrypted session.
async function deviceKey(id: string, credential: number[]) {
  const input = new TextEncoder().encode('pocket-folio/device-unlock/v1/' + id)
  const result = await navigator.credentials.get({
    publicKey: {
      challenge: challenge(),
      userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: new Uint8Array(credential) }],
      extensions: { prf: { eval: { first: input } } } as AuthenticationExtensionsClientInputs,
    },
  })
  if (!(result instanceof PublicKeyCredential)) throw Error('Verification cancelled')
  const extensions = result.getClientExtensionResults() as {
    prf?: { results?: { first?: ArrayBuffer } }
  }
  const secret = extensions.prf?.results?.first
  if (!secret) throw Error('PRF unavailable')
  try {
    return await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt', 'decrypt'])
  } finally {
    new Uint8Array(secret).fill(0)
  }
}

async function enrollPasskey(session: VaultSession) {
  const registration = await navigator.credentials.create({
    publicKey: {
      challenge: challenge(),
      rp: { name: 'Pocket Vault' },
      user: { id: challenge(), name: 'Pocket Vault', displayName: 'Personal vault' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    },
  })
  if (!(registration instanceof PublicKeyCredential)) throw Error('No device credential')
  const extensions = registration.getClientExtensionResults() as { prf?: { enabled?: boolean } }
  if (extensions.prf?.enabled === false) throw Error('PRF unavailable')
  if (!session.isUnlocked) throw Error('Vault locked')
  const credential = Array.from(new Uint8Array(registration.rawId))
  return { key: await deviceKey(session.vaultId, credential), credential }
}

export async function enableDeviceUnlock(session: VaultSession) {
  const id = session.vaultId
  const { key, credential } = isAndroidApp
    ? await enrollBiometrics(id)
    : await enrollPasskey(session)
  try {
    const sealed = await encryptJson(await serializeVaultSession(session), key, {
      vaultId: id,
      recordId: 'device-unlock',
    })
    if (!session.isUnlocked) throw Error('Vault locked')
    localStorage.setItem(keyFor(id), JSON.stringify({ credential, sealed }))
  } catch (error) {
    if (isAndroidApp) await removeBiometrics(id).catch(() => undefined)
    throw error
  }
}

export async function unlockWithDevice(vault: VaultDescriptor) {
  const saved: Registration | null = JSON.parse(localStorage.getItem(keyFor(vault.id)) ?? 'null')
  if (saved?.sealed?.vaultId !== vault.id || saved.sealed.recordId !== 'device-unlock')
    throw Error('Unknown credential')
  if (Array.isArray(saved.credential)) {
    if (isAndroidApp) throw Error('Unknown credential')
    const key = await deviceKey(vault.id, saved.credential)
    return restoreVaultSession(vault, await decryptJson<string>(saved.sealed, key))
  }
  if (!isAndroidApp) throw Error('Unknown credential')
  try {
    const key = await biometricKey(vault.id, saved.credential)
    return await restoreVaultSession(vault, await decryptJson<string>(saved.sealed, key))
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'invalidated') {
      await disableDeviceUnlock(vault.id).catch(() => undefined)
    }
    throw error
  }
}
