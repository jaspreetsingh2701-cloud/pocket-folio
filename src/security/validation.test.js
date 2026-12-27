import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import {
  decryptBytes,
  decryptJson,
  deriveRecoveryWrappingKey,
  encryptBytes,
  encryptJson,
  generateDataEncryptionKey,
  generateRecoveryKey,
  unwrapDataEncryptionKey,
} from './crypto.js'
import {
  unwrapDataEncryptionKeyWithPassword,
  wrapDataEncryptionKeyWithPassword,
} from './passwordKdf.js'
import {
  createVaultSetup,
  confirmVaultRecoveryKey,
  restoreVaultSession,
  serializeVaultSession,
  unlockVault,
  unlockVaultWithRecoveryKey,
} from './vaultLifecycle.js'

const context = { vaultId: 'example-vault', recordId: 'field:sample' }
const password = 'Only for this disposable test'
let setup, key
beforeAll(async () => {
  setup = await createVaultSetup(password)
  key = await generateDataEncryptionKey()
})
afterEach(() => vi.unstubAllGlobals())

test('setup, recovery and password wrapping require a working platform crypto provider', async () => {
  vi.stubGlobal('crypto', undefined)
  expect(() => generateRecoveryKey()).toThrow(/Web Crypto/)
  await expect(createVaultSetup(password)).rejects.toThrow(/Web Crypto/)
  await expect(wrapDataEncryptionKeyWithPassword(key, password, context)).rejects.toThrow(
    /Web Crypto/,
  )
})

test('missing keys and invalid vault identifiers are refused before encryption', async () => {
  await expect(encryptJson({}, null, context)).rejects.toThrow(/encryption key/)
  for (const vaultId of ['', 'x'.repeat(129), null]) {
    await expect(encryptJson({}, key, { ...context, vaultId })).rejects.toThrow(/vault identifier/)
  }
})

test.each(['', null, 'x'.repeat(257)])(
  'invalid record ID is rejected for JSON and files (%#)',
  async (recordId) => {
    await expect(encryptJson({}, key, { ...context, recordId })).rejects.toThrow(
      /record identifier/,
    )
    await expect(encryptBytes(new Uint8Array([1]), key, { ...context, recordId })).rejects.toThrow(
      /record identifier/,
    )
  },
)

test('invalid metadata never reaches the record reader', async () => {
  const json = await encryptJson({ name: 'Demo' }, key, context)
  const bytes = await encryptBytes(new Uint8Array([0, 255]), key, context)
  for (const [read, record] of [
    [decryptJson, json],
    [decryptBytes, bytes],
  ]) {
    await expect(read({ ...record, version: 99 }, key)).rejects.toThrow(/Unsupported/)
    await expect(read({ ...record, recordId: '' }, key)).rejects.toThrow(/identifier/)
    await expect(read({ ...record, nonce: 'AQ' }, key)).rejects.toThrow(/nonce/)
  }
  await expect(decryptBytes(json, key)).rejects.toThrow(/Unsupported/)
  await expect(unwrapDataEncryptionKey(null, key)).rejects.toThrow(/key envelope/)
})

test('empty or truncated recovery material cannot establish a session', async () => {
  await expect(
    deriveRecoveryWrappingKey('AQ', new Uint8Array(16), context.vaultId),
  ).rejects.toThrow(/material/)
  await expect(confirmVaultRecoveryKey(setup, '')).rejects.toThrow(/recovery key/)
  await expect(unlockVaultWithRecoveryKey(setup.vault, '   ')).rejects.toThrow(/recovery key/)
  await expect(unlockVault(null, password)).rejects.toThrow(/vault descriptor/)
})

test('malformed password metadata is rejected before key derivation', async () => {
  const envelope = setup.vault.passwordEnvelope
  for (const salt of ['***', 'AQ', null]) {
    await expect(
      unwrapDataEncryptionKeyWithPassword(
        { ...envelope, kdf: { ...envelope.kdf, salt } },
        password,
      ),
    ).rejects.toThrow(/salt/)
  }
})

test('a locked session cannot be exported or resumed with malformed data', async () => {
  const { session } = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  session.lock()
  await expect(serializeVaultSession(session)).rejects.toThrow(/unlocked/)
  for (const value of [null, '', '!', 'AQ']) {
    await expect(restoreVaultSession(setup.vault, value)).rejects.toThrow(/session key/)
  }
})
