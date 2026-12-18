import {
  deriveRecoveryWrappingKey,
  generateDataEncryptionKey,
  generateRecoveryKey,
  unwrapDataEncryptionKey,
  wrapDataEncryptionKey,
} from './crypto.js'
import {
  unwrapDataEncryptionKeyWithPassword,
  wrapDataEncryptionKeyWithPassword,
} from './passwordKdf.js'

const VAULT_VERSION = 1
const RECOVERY_SALT_BYTES = 16

function cryptoApi() {
  const api = globalThis.crypto
  if (!api?.subtle || !api.getRandomValues || !api.randomUUID) {
    throw new Error('A secure Web Crypto environment is required')
  }
  return api
}

function toBase64Url(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '')
}

function assertVault(vault) {
  if (!vault || vault.version !== VAULT_VERSION || typeof vault.id !== 'string'
    || vault.id.length < 8 || !vault.passwordEnvelope || !vault.recovery?.salt
    || !vault.recovery?.wrappedKey) {
    throw new Error('Invalid or unsupported vault descriptor')
  }
  if (vault.passwordEnvelope.wrappedKey?.vaultId !== vault.id
    || vault.recovery.wrappedKey.vaultId !== vault.id
    || vault.recovery.wrappedKey.kind !== 'recovery') {
    throw new Error('Vault key metadata does not match its identifier')
  }
}

function createSession(vaultId, dataKey) {
  let key = dataKey
  return Object.freeze({
    vaultId,
    get isUnlocked() {
      return key !== null
    },
    getDataKey() {
      if (!key) throw new Error('Vault is locked')
      return key
    },
    lock() {
      key = null
    },
  })
}

/**
 * Creates a pending vault setup. Do not persist its descriptor until the user
 * has confirmed the recovery key with confirmVaultRecoveryKey().
 */
export async function createVaultSetup(password) {
  const id = cryptoApi().randomUUID()
  const dataKey = await generateDataEncryptionKey()
  const recoveryKey = generateRecoveryKey()
  const recoverySalt = cryptoApi().getRandomValues(new Uint8Array(RECOVERY_SALT_BYTES))
  const [passwordEnvelope, recoveryWrappingKey] = await Promise.all([
    wrapDataEncryptionKeyWithPassword(dataKey, password, { vaultId: id }),
    deriveRecoveryWrappingKey(recoveryKey, recoverySalt, id),
  ])
  const recoveryWrappedKey = await wrapDataEncryptionKey(dataKey, recoveryWrappingKey, {
    vaultId: id,
    kind: 'recovery',
  })
  return {
    recoveryKey,
    vault: {
      version: VAULT_VERSION,
      id,
      createdAt: new Date().toISOString(),
      passwordEnvelope,
      recovery: {
        salt: toBase64Url(recoverySalt),
        wrappedKey: recoveryWrappedKey,
      },
    },
  }
}

/** Confirms the displayed recovery key by successfully unwrapping the DEK. */
export async function confirmVaultRecoveryKey(setup, recoveryKey) {
  assertVault(setup?.vault)
  if (typeof recoveryKey !== 'string' || recoveryKey.length === 0) {
    throw new Error('Enter the recovery key to confirm vault setup')
  }
  const recoveryWrappingKey = await deriveRecoveryWrappingKey(
    recoveryKey,
    setup.vault.recovery.salt,
    setup.vault.id,
  )
  const dataKey = await unwrapDataEncryptionKey(setup.vault.recovery.wrappedKey, recoveryWrappingKey)
  return {
    vault: setup.vault,
    session: createSession(setup.vault.id, dataKey),
  }
}

export async function unlockVault(vault, password) {
  assertVault(vault)
  const dataKey = await unwrapDataEncryptionKeyWithPassword(vault.passwordEnvelope, password)
  return createSession(vault.id, dataKey)
}

/** Unlocks a vault descriptor directly with its recovery key without changing either wrapper. */
export async function unlockVaultWithRecoveryKey(vault, recoveryKey) {
  assertVault(vault)
  if (typeof recoveryKey !== 'string' || recoveryKey.trim().length === 0) {
    throw new Error('Enter the recovery key')
  }
  try {
    const recoveryWrappingKey = await deriveRecoveryWrappingKey(
      recoveryKey.trim(),
      vault.recovery.salt,
      vault.id,
    )
    const dataKey = await unwrapDataEncryptionKey(vault.recovery.wrappedKey, recoveryWrappingKey)
    return createSession(vault.id, dataKey)
  } catch {
    throw new Error('Unable to unlock vault')
  }
}

/** Recovery keeps the same DEK and recovery wrapper, replacing only password wrapping. */
export async function recoverVaultWithNewPassword(vault, recoveryKey, newPassword) {
  assertVault(vault)
  const recoveryWrappingKey = await deriveRecoveryWrappingKey(
    recoveryKey,
    vault.recovery.salt,
    vault.id,
  )
  const dataKey = await unwrapDataEncryptionKey(vault.recovery.wrappedKey, recoveryWrappingKey)
  const passwordEnvelope = await wrapDataEncryptionKeyWithPassword(dataKey, newPassword, {
    vaultId: vault.id,
  })
  const updatedVault = { ...vault, passwordEnvelope }
  return {
    vault: updatedVault,
    session: createSession(vault.id, dataKey),
  }
}

export const vaultDescriptorVersion = VAULT_VERSION


/**
 * Session-only key handoff. sessionStorage survives a page refresh in the same
 * tab, but is cleared when that tab's browsing session ends. Never store the
 * master password or recovery key.
 */
export async function serializeVaultSession(session) {
  if (!session?.isUnlocked || typeof session.getDataKey !== 'function') {
    throw new Error('An unlocked vault session is required')
  }
  const raw = new Uint8Array(await cryptoApi().subtle.exportKey('raw', session.getDataKey()))
  try {
    let binary = ''
    for (const byte of raw) binary += String.fromCharCode(byte)
    return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '')
  } finally {
    raw.fill(0)
  }
}

export async function restoreVaultSession(vault, serializedKey) {
  assertVault(vault)
  if (typeof serializedKey !== 'string' || !/^[A-Za-z0-9_-]+$/.test(serializedKey)) {
    throw new Error('Invalid session key')
  }
  const base64 = serializedKey.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4))
  const raw = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  if (raw.length !== 32) {
    raw.fill(0)
    throw new Error('Invalid session key length')
  }
  try {
    const dataKey = await cryptoApi().subtle.importKey(
      'raw', raw, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'],
    )
    return createSession(vault.id, dataKey)
  } finally {
    raw.fill(0)
  }
}
