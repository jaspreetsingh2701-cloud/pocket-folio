import { argon2id } from 'hash-wasm'
import { unwrapDataEncryptionKey, wrapDataEncryptionKey } from './crypto.js'

const KDF_VERSION = 1
const ARGON2_VERSION = 19
const MEMORY_KIB = 64 * 1024
const ITERATIONS = 3
const PARALLELISM = 1
const SALT_BYTES = 16
const KEY_BYTES = 32
const encoder = new TextEncoder()

function cryptoApi() {
  const api = globalThis.crypto
  if (!api?.subtle || !api.getRandomValues) {
    throw new Error('A secure Web Crypto environment is required')
  }
  return api
}

function toBase64Url(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '')
}

function fromBase64Url(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error('Invalid password envelope salt')
  }
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function passwordBytes(password) {
  if (typeof password !== 'string') throw new Error('Master password must be a string')
  const bytes = encoder.encode(password)
  if (bytes.length === 0 || bytes.length > 1024) {
    bytes.fill(0)
    throw new Error('Master password must contain between 1 and 1024 UTF-8 bytes')
  }
  return bytes
}

async function deriveKey(password, salt) {
  const secret = passwordBytes(password)
  let rawKey
  try {
    rawKey = await argon2id({
      password: secret,
      salt,
      parallelism: PARALLELISM,
      iterations: ITERATIONS,
      memorySize: MEMORY_KIB,
      hashLength: KEY_BYTES,
      outputType: 'binary',
    })
    return await cryptoApi().subtle.importKey(
      'raw',
      rawKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
  } finally {
    secret.fill(0)
    rawKey?.fill(0)
  }
}

function assertPasswordEnvelope(envelope) {
  const kdf = envelope?.kdf
  if (!envelope || envelope.version !== KDF_VERSION || envelope.kind !== 'password'
    || kdf?.algorithm !== 'Argon2id' || kdf.version !== ARGON2_VERSION
    || kdf.memoryKiB !== MEMORY_KIB || kdf.iterations !== ITERATIONS
    || kdf.parallelism !== PARALLELISM) {
    throw new Error('Unsupported password key envelope')
  }
  const salt = fromBase64Url(kdf.salt)
  if (salt.length !== SALT_BYTES) throw new Error('Invalid password envelope salt')
  return salt
}

/**
 * Derives a password KEK and wraps the vault DEK. The password and KEK are
 * never returned or persisted. KDF parameters are deliberately fixed and
 * validated on unlock to prevent attacker-controlled resource exhaustion.
 */
export async function wrapDataEncryptionKeyWithPassword(dataKey, password, { vaultId }) {
  const salt = cryptoApi().getRandomValues(new Uint8Array(SALT_BYTES))
  const wrappingKey = await deriveKey(password, salt)
  const wrappedKey = await wrapDataEncryptionKey(dataKey, wrappingKey, {
    vaultId,
    kind: 'password',
  })
  return {
    version: KDF_VERSION,
    kind: 'password',
    kdf: {
      algorithm: 'Argon2id',
      version: ARGON2_VERSION,
      memoryKiB: MEMORY_KIB,
      iterations: ITERATIONS,
      parallelism: PARALLELISM,
      salt: toBase64Url(salt),
    },
    wrappedKey,
  }
}

/** Re-derives the password KEK from authenticated, allow-listed KDF metadata. */
export async function unwrapDataEncryptionKeyWithPassword(envelope, password) {
  const salt = assertPasswordEnvelope(envelope)
  const wrappingKey = await deriveKey(password, salt)
  try {
    return await unwrapDataEncryptionKey(envelope.wrappedKey, wrappingKey)
  } catch {
    throw new Error('Unable to unlock vault: password or envelope is invalid')
  } finally {
    salt.fill(0)
  }
}

export const passwordKdfParameters = Object.freeze({
  algorithm: 'Argon2id',
  version: ARGON2_VERSION,
  memoryKiB: MEMORY_KIB,
  iterations: ITERATIONS,
  parallelism: PARALLELISM,
})
