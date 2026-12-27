import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  decryptJson,
  encryptJson,
  generateDataEncryptionKey,
} from './crypto.js'
import {
  passwordKdfParameters,
  unwrapDataEncryptionKeyWithPassword,
  wrapDataEncryptionKeyWithPassword,
} from './passwordKdf.js'

const vaultId = 'vault-password-0001'

test('wraps and unwraps the DEK with an Argon2id password KEK', async () => {
  const dataKey = await generateDataEncryptionKey()
  const envelope = await wrapDataEncryptionKeyWithPassword(dataKey, 'correct horse battery staple', { vaultId })
  const unlockedKey = await unwrapDataEncryptionKeyWithPassword(envelope, 'correct horse battery staple')
  const record = await encryptJson({ ready: true }, dataKey, { vaultId, recordId: 'record-1' })
  assert.deepEqual(await decryptJson(record, unlockedKey), { ready: true })
  assert.equal(envelope.kdf.algorithm, 'Argon2id')
  assert.equal(envelope.kdf.salt.length, 22)
  assert.equal('password' in envelope, false)
})

test('rejects an incorrect password', async () => {
  const dataKey = await generateDataEncryptionKey()
  const envelope = await wrapDataEncryptionKeyWithPassword(dataKey, 'correct password', { vaultId })
  await assert.rejects(
    unwrapDataEncryptionKeyWithPassword(envelope, 'incorrect password'),
    /Unable to unlock vault/,
  )
})

test('rejects altered or unsupported KDF parameters before deriving', async () => {
  const dataKey = await generateDataEncryptionKey()
  const envelope = await wrapDataEncryptionKeyWithPassword(dataKey, 'test password', { vaultId })
  await assert.rejects(
    unwrapDataEncryptionKeyWithPassword({
      ...envelope,
      kdf: { ...envelope.kdf, memoryKiB: 1024 },
    }, 'test password'),
    /Unsupported password key envelope/,
  )
  assert.equal(passwordKdfParameters.memoryKiB, 65536)
})

test('rejects empty and excessively long passwords', async () => {
  const dataKey = await generateDataEncryptionKey()
  await assert.rejects(
    wrapDataEncryptionKeyWithPassword(dataKey, '', { vaultId }),
    /Master password/,
  )
  await assert.rejects(
    wrapDataEncryptionKeyWithPassword(dataKey, 'x'.repeat(1025), { vaultId }),
    /Master password/,
  )
})
