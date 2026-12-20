import { decryptJson, encryptJson, type EncryptedRecord } from '../../security/crypto'
import {
  restoreVaultSession,
  serializeVaultSession,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle'

interface Registration {
  credential: number[]
  sealed: EncryptedRecord
}
const keyFor = (id: string) => 'pocket-folio-passkey:' + id
const challenge = () => crypto.getRandomValues(new Uint8Array(32))

export function hasDeviceUnlock(id: string) {
  try {
    return !!window.PublicKeyCredential && !!localStorage.getItem(keyFor(id))
  } catch {
    return false
  }
}
export function disableDeviceUnlock(id: string) {
  localStorage.removeItem(keyFor(id))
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

export async function enableDeviceUnlock(session: VaultSession) {
  const id = session.vaultId
  const registration = await navigator.credentials.create({
    publicKey: {
      challenge: challenge(),
      rp: { name: 'Pocket Folio' },
      user: { id: challenge(), name: 'Pocket Folio', displayName: 'Personal vault' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    },
  })
  if (!(registration instanceof PublicKeyCredential)) throw Error('No device credential')
  const credential = Array.from(new Uint8Array(registration.rawId))
  const key = await deviceKey(id, credential)
  const sealed = await encryptJson(await serializeVaultSession(session), key, {
    vaultId: id,
    recordId: 'device-unlock',
  })
  if (session.isUnlocked) localStorage.setItem(keyFor(id), JSON.stringify({ credential, sealed }))
}
export async function unlockWithDevice(vault: VaultDescriptor) {
  const saved: Registration = JSON.parse(localStorage.getItem(keyFor(vault.id)) ?? 'null')
  if (saved.sealed.vaultId !== vault.id || saved.sealed.recordId !== 'device-unlock')
    throw Error('Unknown credential')
  const key = await deviceKey(vault.id, saved.credential)
  return restoreVaultSession(vault, await decryptJson<string>(saved.sealed, key))
}
