import { Capacitor, registerPlugin } from '@capacitor/core'

export const isAndroidApp = Capacitor.getPlatform() === 'android'

type Vault = { vaultId: string }
export type BiometricEnvelope = { wrapped: string; nonce: string }
type Verification = BiometricEnvelope & { secret: string }

const biometrics = registerPlugin<{
  status(): Promise<{ status: string }>
  enroll(options: Vault): Promise<Verification>
  unlock(options: Vault & BiometricEnvelope): Promise<Verification>
  remove(options: Vault): Promise<void>
}>('VaultBiometrics')

export function biometricError(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined
  switch (code) {
    case 'not_enrolled':
      return 'Set up a fingerprint or supported face unlock in Android settings, then reopen Security.'
    case 'unsupported':
      return 'This device has no biometric sensor suitable for vault encryption. Use your vault password.'
    case 'update_required':
      return 'Install the Android security update to use biometrics. Your vault password still works.'
    case 'invalidated':
      return 'Biometric access has changed. Use your vault password, then set up biometrics again in Security.'
    case 'cancelled':
      return 'Verification cancelled. You can still use your vault password.'
    case 'locked_out':
      return 'Android has locked biometric verification. Use your vault password or try again later.'
    case 'busy':
      return 'Finish the current biometric prompt and try again.'
    case 'remove_failed':
      return 'Could not remove the biometric key. Try again.'
    default:
      return 'Biometrics are unavailable. Try again later or use your vault password.'
  }
}

export async function biometricAvailability() {
  try {
    const { status } = await biometrics.status()
    return status === 'ready' ? '' : biometricError({ code: status })
  } catch (error) {
    return biometricError(error)
  }
}

// Persist only the device-wrapped secret. The Keystore key stays in Android.
async function importSecret(secret: string) {
  const bytes = Uint8Array.from(atob(secret), (character) => character.charCodeAt(0))
  try {
    if (bytes.length !== 32) throw Error('Invalid biometric key')
    return await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])
  } finally {
    bytes.fill(0)
  }
}

export async function enrollBiometrics(vaultId: string) {
  const { secret, wrapped, nonce } = await biometrics.enroll({ vaultId })
  return { key: await importSecret(secret), credential: { wrapped, nonce } }
}

export async function biometricKey(vaultId: string, { wrapped, nonce }: BiometricEnvelope) {
  const { secret } = await biometrics.unlock({ vaultId, wrapped, nonce })
  return importSecret(secret)
}

export function removeBiometrics(vaultId: string) {
  return biometrics.remove({ vaultId })
}
