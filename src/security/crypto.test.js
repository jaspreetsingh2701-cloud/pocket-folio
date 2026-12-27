import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  decryptBytes,
  decryptJson,
  deriveRecoveryWrappingKey,
  encryptBytes,
  encryptJson,
  generateDataEncryptionKey,
  generateRecoveryKey,
  unwrapDataEncryptionKey,
  wrapDataEncryptionKey,
} from './crypto.js'

const vaultId = 'vault-test-0001'

async function recoveryMaterial() {
  const recoveryKey = generateRecoveryKey()
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const wrappingKey = await deriveRecoveryWrappingKey(recoveryKey, salt, vaultId)
  return { recoveryKey, salt, wrappingKey }
}

test('encrypts and decrypts JSON with authenticated record context', async () => {
  const key = await generateDataEncryptionKey()
  const value = { label: 'Passport number', value: 'SYNTHETIC-123', nested: [1, true] }
  const encrypted = await encryptJson(value, key, { vaultId, recordId: 'record-1' })
  assert.notEqual(encrypted.ciphertext, JSON.stringify(value))
  assert.deepEqual(await decryptJson(encrypted, key), value)
})

test('rejects modified ciphertext and mismatched record context', async () => {
  const key = await generateDataEncryptionKey()
  const encrypted = await encryptJson({ value: 'private' }, key, { vaultId, recordId: 'record-1' })
  const tampered = { ...encrypted, ciphertext: encrypted.ciphertext.slice(0, -2) + 'AA' }
  await assert.rejects(decryptJson(tampered, key), /authentication failed/)
  await assert.rejects(
    decryptJson({ ...encrypted, recordId: 'record-2' }, key),
    /authentication failed/,
  )
})

test('encrypts binary attachment bytes with authenticated record context', async () => {
  const key = await generateDataEncryptionKey()
  const original = new Uint8Array([0, 1, 2, 127, 128, 254, 255])
  const encrypted = await encryptBytes(original, key, { vaultId, recordId: 'attachment:id:pan:file-1' })
  assert.equal(encrypted.binary, true)
  assert.notDeepEqual(encrypted.ciphertext, original)
  assert.deepEqual(await decryptBytes(encrypted, key), original)
  await assert.rejects(decryptBytes({ ...encrypted, recordId: 'attachment:id:aadhaar:file-1' }, key), /authentication failed/)
})

test('wraps and unwraps the vault data key with a recovery key', async () => {
  const dataKey = await generateDataEncryptionKey()
  const { recoveryKey, salt, wrappingKey } = await recoveryMaterial()
  const envelope = await wrapDataEncryptionKey(dataKey, wrappingKey, { vaultId, kind: 'recovery' })
  const unlockedKey = await unwrapDataEncryptionKey(envelope, wrappingKey)
  const encrypted = await encryptJson({ ok: true }, dataKey, { vaultId, recordId: 'record-2' })
  assert.deepEqual(await decryptJson(encrypted, unlockedKey), { ok: true })
  const wrongKey = generateRecoveryKey()
  const wrongWrappingKey = await deriveRecoveryWrappingKey(wrongKey, salt, vaultId)
  await assert.rejects(unwrapDataEncryptionKey(envelope, wrongWrappingKey), /Unable to unlock vault/)
  assert.equal(recoveryKey.length > 0, true)
})

test('binds wrapped keys to their vault and wrapper type', async () => {
  const dataKey = await generateDataEncryptionKey()
  const { wrappingKey } = await recoveryMaterial()
  const envelope = await wrapDataEncryptionKey(dataKey, wrappingKey, { vaultId, kind: 'recovery' })
  await assert.rejects(
    unwrapDataEncryptionKey({ ...envelope, vaultId: 'another-vault-0002' }, wrappingKey),
    /Unable to unlock vault/,
  )
  await assert.rejects(
    unwrapDataEncryptionKey({ ...envelope, kind: 'password' }, wrappingKey),
    /Unable to unlock vault/,
  )
})

test('uses a fresh nonce for each encrypted record', async () => {
  const key = await generateDataEncryptionKey()
  const first = await encryptJson({ value: 1 }, key, { vaultId, recordId: 'record-1' })
  const second = await encryptJson({ value: 1 }, key, { vaultId, recordId: 'record-1' })
  assert.notEqual(first.nonce, second.nonce)
})
