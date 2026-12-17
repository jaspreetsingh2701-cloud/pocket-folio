const ENVELOPE_VERSION = 1
const AES_ALGORITHM = 'AES-GCM'
const AES_KEY_LENGTH = 256
const NONCE_LENGTH = 12
const TAG_LENGTH = 128
const RECOVERY_KEY_LENGTH = 32
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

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
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error('Invalid encoded cryptographic data')
  }
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function randomBytes(length) {
  return cryptoApi().getRandomValues(new Uint8Array(length))
}

function assertVaultId(vaultId) {
  if (typeof vaultId !== 'string' || vaultId.length < 8 || vaultId.length > 128) {
    throw new Error('Invalid vault identifier')
  }
}

function assertAesKey(key) {
  if (!(key instanceof CryptoKey) || key.algorithm.name !== AES_ALGORITHM
    || key.algorithm.length !== AES_KEY_LENGTH) {
    throw new Error('Invalid vault encryption key')
  }
}

async function importAesKey(raw, extractable = false) {
  return cryptoApi().subtle.importKey(
    'raw',
    raw,
    { name: AES_ALGORITHM, length: AES_KEY_LENGTH },
    extractable,
    ['encrypt', 'decrypt'],
  )
}

export async function generateDataEncryptionKey() {
  const raw = randomBytes(AES_KEY_LENGTH / 8)
  try {
    return await importAesKey(raw, true)
  } finally {
    raw.fill(0)
  }
}

export function generateRecoveryKey() {
  return toBase64Url(randomBytes(RECOVERY_KEY_LENGTH))
}

export async function deriveRecoveryWrappingKey(recoveryKey, salt, vaultId) {
  assertVaultId(vaultId)
  const secret = fromBase64Url(recoveryKey)
  const saltBytes = typeof salt === 'string' ? fromBase64Url(salt) : salt
  if (secret.length !== RECOVERY_KEY_LENGTH || !(saltBytes instanceof Uint8Array) || saltBytes.length !== 16) {
    secret.fill(0)
    throw new Error('Invalid recovery key material')
  }
  try {
    const material = await cryptoApi().subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey'])
    return await cryptoApi().subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: saltBytes,
        info: encoder.encode('pocket-folio:recovery-wrap:v1:' + vaultId),
      },
      material,
      { name: AES_ALGORITHM, length: AES_KEY_LENGTH },
      false,
      ['encrypt', 'decrypt'],
    )
  } finally {
    secret.fill(0)
  }
}

export async function wrapDataEncryptionKey(dataKey, wrappingKey, { vaultId, kind }) {
  assertAesKey(dataKey)
  assertAesKey(wrappingKey)
  assertVaultId(vaultId)
  if (kind !== 'recovery' && kind !== 'password') throw new Error('Unsupported key wrapper type')

  const rawKey = new Uint8Array(await cryptoApi().subtle.exportKey('raw', dataKey))
  const nonce = randomBytes(NONCE_LENGTH)
  const additionalData = encoder.encode(`pocket-folio:dek:v${ENVELOPE_VERSION}:${kind}:${vaultId}`)
  try {
    const ciphertext = await cryptoApi().subtle.encrypt(
      { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
      wrappingKey,
      rawKey,
    )
    return {
      version: ENVELOPE_VERSION,
      algorithm: AES_ALGORITHM,
      kind,
      vaultId,
      nonce: toBase64Url(nonce),
      ciphertext: toBase64Url(new Uint8Array(ciphertext)),
    }
  } finally {
    rawKey.fill(0)
  }
}

export async function unwrapDataEncryptionKey(envelope, wrappingKey) {
  assertAesKey(wrappingKey)
  if (!envelope || envelope.version !== ENVELOPE_VERSION || envelope.algorithm !== AES_ALGORITHM
    || !['recovery', 'password'].includes(envelope.kind)) {
    throw new Error('Unsupported key envelope')
  }
  assertVaultId(envelope.vaultId)
  const nonce = fromBase64Url(envelope.nonce)
  if (nonce.length !== NONCE_LENGTH) throw new Error('Invalid key envelope nonce')
  const additionalData = encoder.encode(
    `pocket-folio:dek:v${ENVELOPE_VERSION}:${envelope.kind}:${envelope.vaultId}`,
  )
  let rawKey
  try {
    const plaintext = await cryptoApi().subtle.decrypt(
      { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
      wrappingKey,
      fromBase64Url(envelope.ciphertext),
    )
    rawKey = new Uint8Array(plaintext)
    if (rawKey.length !== AES_KEY_LENGTH / 8) throw new Error('Invalid wrapped key length')
    return await importAesKey(rawKey, true)
  } catch {
    throw new Error('Unable to unlock vault: key or envelope is invalid')
  } finally {
    rawKey?.fill(0)
  }
}

export async function encryptJson(value, dataKey, { vaultId, recordId }) {
  assertAesKey(dataKey)
  assertVaultId(vaultId)
  if (typeof recordId !== 'string' || !recordId || recordId.length > 256) {
    throw new Error('Invalid record identifier')
  }
  const nonce = randomBytes(NONCE_LENGTH)
  const additionalData = encoder.encode(`pocket-folio:record:v${ENVELOPE_VERSION}:${vaultId}:${recordId}`)
  const ciphertext = await cryptoApi().subtle.encrypt(
    { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
    dataKey,
    encoder.encode(JSON.stringify(value)),
  )
  return {
    version: ENVELOPE_VERSION,
    algorithm: AES_ALGORITHM,
    vaultId,
    recordId,
    nonce: toBase64Url(nonce),
    ciphertext: toBase64Url(new Uint8Array(ciphertext)),
  }
}

export async function decryptJson(envelope, dataKey) {
  assertAesKey(dataKey)
  if (!envelope || envelope.version !== ENVELOPE_VERSION || envelope.algorithm !== AES_ALGORITHM) {
    throw new Error('Unsupported encrypted record')
  }
  assertVaultId(envelope.vaultId)
  if (typeof envelope.recordId !== 'string' || !envelope.recordId) {
    throw new Error('Invalid encrypted record identifier')
  }
  const nonce = fromBase64Url(envelope.nonce)
  if (nonce.length !== NONCE_LENGTH) throw new Error('Invalid encrypted record nonce')
  const additionalData = encoder.encode(
    `pocket-folio:record:v${ENVELOPE_VERSION}:${envelope.vaultId}:${envelope.recordId}`,
  )
  try {
    const plaintext = await cryptoApi().subtle.decrypt(
      { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
      dataKey,
      fromBase64Url(envelope.ciphertext),
    )
    return JSON.parse(decoder.decode(plaintext))
  } catch {
    throw new Error('Unable to decrypt record: authentication failed or data is invalid')
  }
}


export async function encryptBytes(value, dataKey, { vaultId, recordId }) {
  assertAesKey(dataKey)
  assertVaultId(vaultId)
  if (typeof recordId !== 'string' || !recordId || recordId.length > 256) {
    throw new Error('Invalid encrypted binary record identifier')
  }
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value)
  const nonce = randomBytes(NONCE_LENGTH)
  const additionalData = encoder.encode(`pocket-folio:record:v${ENVELOPE_VERSION}:${vaultId}:${recordId}`)
  const ciphertext = await cryptoApi().subtle.encrypt(
    { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
    dataKey,
    bytes,
  )
  return {
    version: ENVELOPE_VERSION,
    algorithm: AES_ALGORITHM,
    vaultId,
    recordId,
    nonce: toBase64Url(nonce),
    ciphertext: toBase64Url(new Uint8Array(ciphertext)),
    binary: true,
  }
}

export async function decryptBytes(envelope, dataKey) {
  assertAesKey(dataKey)
  if (!envelope || envelope.version !== ENVELOPE_VERSION || envelope.algorithm !== AES_ALGORITHM
    || envelope.binary !== true) throw new Error('Unsupported encrypted binary record')
  assertVaultId(envelope.vaultId)
  if (typeof envelope.recordId !== 'string' || !envelope.recordId) {
    throw new Error('Invalid encrypted binary record identifier')
  }
  const nonce = fromBase64Url(envelope.nonce)
  if (nonce.length !== NONCE_LENGTH) throw new Error('Invalid encrypted binary record nonce')
  const additionalData = encoder.encode(
    `pocket-folio:record:v${ENVELOPE_VERSION}:${envelope.vaultId}:${envelope.recordId}`,
  )
  try {
    const plaintext = await cryptoApi().subtle.decrypt(
      { name: AES_ALGORITHM, iv: nonce, additionalData, tagLength: TAG_LENGTH },
      dataKey,
      fromBase64Url(envelope.ciphertext),
    )
    return new Uint8Array(plaintext)
  } catch {
    throw new Error('Unable to decrypt binary record: authentication failed or data is invalid')
  }
}

export const cryptoEnvelopeVersion = ENVELOPE_VERSION
