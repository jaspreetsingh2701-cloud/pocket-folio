import { test } from 'vitest'
import assert from 'node:assert/strict'
import { decryptJson, encryptJson } from './crypto.js'
import {
  confirmVaultRecoveryKey,
  createVaultSetup,
  recoverVaultWithNewPassword,
  unlockVault,
  unlockVaultWithRecoveryKey,
  serializeVaultSession,
  restoreVaultSession,
} from './vaultLifecycle.js'

test('creates a pending vault and requires recovery-key confirmation', async () => {
  const setup = await createVaultSetup('a strong master password')
  assert.equal(setup.vault.version, 1)
  assert.equal(setup.vault.passwordEnvelope.kind, 'password')
  assert.equal(setup.vault.recovery.wrappedKey.kind, 'recovery')
  await assert.rejects(
    confirmVaultRecoveryKey(setup, 'A'.repeat(43)),
    /Unable to unlock vault/,
  )
  const confirmed = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  assert.equal(confirmed.vault.id, setup.vault.id)
  assert.equal(confirmed.session.isUnlocked, true)
})

test('unlocks with the password and locks the in-memory session', async () => {
  const setup = await createVaultSetup('master password')
  const confirmed = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const unlocked = await unlockVault(setup.vault, 'master password')
  const record = await encryptJson({ value: 'test' }, unlocked.getDataKey(), {
    vaultId: setup.vault.id,
    recordId: 'record-1',
  })
  assert.deepEqual(await decryptJson(record, confirmed.session.getDataKey()), { value: 'test' })
  unlocked.lock()
  assert.equal(unlocked.isUnlocked, false)
  assert.throws(() => unlocked.getDataKey(), /Vault is locked/)
})

test('rejects a wrong password and malformed vault metadata', async () => {
  const setup = await createVaultSetup('master password')
  await assert.rejects(unlockVault(setup.vault, 'wrong password'), /Unable to unlock vault/)
  await assert.rejects(
    unlockVault({ ...setup.vault, id: 'different-vault-id' }, 'master password'),
    /metadata does not match/,
  )
})

test('recovers with the recovery key and replaces only password access', async () => {
  const setup = await createVaultSetup('old password')
  const confirmed = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const recovered = await recoverVaultWithNewPassword(
    setup.vault,
    setup.recoveryKey,
    'new password',
  )
  await assert.rejects(unlockVault(recovered.vault, 'old password'), /Unable to unlock vault/)
  const unlocked = await unlockVault(recovered.vault, 'new password')
  const record = await encryptJson({ preserved: true }, confirmed.session.getDataKey(), {
    vaultId: setup.vault.id,
    recordId: 'record-2',
  })
  assert.deepEqual(await decryptJson(record, unlocked.getDataKey()), { preserved: true })
  assert.deepEqual(recovered.vault.recovery, setup.vault.recovery)
})

test('unlocks a backup descriptor with its recovery key without changing the descriptor', async () => {
  const setup = await createVaultSetup('master password')
  const originalDescriptor = structuredClone(setup.vault)
  const created = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const encrypted = await encryptJson({ restored: true }, created.session.getDataKey(), {
    vaultId: setup.vault.id,
    recordId: 'backup-record',
  })

  const restoredSession = await unlockVaultWithRecoveryKey(setup.vault, setup.recoveryKey)
  assert.deepEqual(await decryptJson(encrypted, restoredSession.getDataKey()), { restored: true })
  assert.deepEqual(setup.vault, originalDescriptor)
  await assert.rejects(
    unlockVaultWithRecoveryKey(setup.vault, 'incorrect recovery key'),
    /Unable to unlock vault/,
  )
})


test('restores an unlocked session from a tab-scoped serialized key after refresh', async () => {
  const setup = await createVaultSetup('master password')
  const confirmed = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const serialized = await serializeVaultSession(confirmed.session)
  const restored = await restoreVaultSession(setup.vault, serialized)
  const record = await encryptJson({ survives: 'refresh' }, restored.getDataKey(), {
    vaultId: setup.vault.id,
    recordId: 'refresh-session-test',
  })
  assert.deepEqual(await decryptJson(record, confirmed.session.getDataKey()), { survives: 'refresh' })
  restored.lock()
  assert.equal(restored.isUnlocked, false)
  await assert.rejects(restoreVaultSession(setup.vault, 'invalid'), /Invalid session key/)
})
