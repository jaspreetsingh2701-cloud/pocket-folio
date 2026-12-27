import assert from 'node:assert/strict'
import { test } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import {
  createVaultSetup,
  confirmVaultRecoveryKey,
  unlockVault,
} from '../../security/vaultLifecycle.js'
import { checkStorageGrowth, storageBounds, storageIssue, saveShare } from './storagePolicy.js'
import {
  eraseVault,
  saveEncryptedAppData,
  loadEncryptedAppData,
  loadVaultDescriptor,
  saveVaultDescriptor,
  exportEncryptedBackup,
  restoreEncryptedBackup,
} from './mobileDatabase.js'

test('storage limit defaults to one third, respects existing data and caps at half', () => {
  assert.deepEqual(storageBounds(100, 900), { minimum: 100, maximum: 450, limit: 300 })
  assert.equal(storageBounds(410, 900, 0.2).limit, 410)
  assert.equal(storageBounds(1, 900, 0.8).limit, 450)
  assert.equal(storageBounds(500, 900).limit, 500)
  assert.throws(() => saveShare(1), RangeError)
})
test('physical quota errors remain distinct from app limit errors', async () => {
  const error = new DOMException('full', 'QuotaExceededError')
  assert.equal(storageIssue(error), 'Device storage full')
  assert.equal(storageIssue(new Error()), null)
  assert.equal(storageIssue({ name: 'StorageLimitError' }), 'Storage limit reached')
  await checkStorageGrowth([], [{ value: 'works without StorageManager' }])
})

test('save, quota, restore, and reset keep the active vault consistent', async (t) => {
  const estimate = { quota: 300000, usage: 0 }
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => estimate },
  })
  globalThis.indexedDB = new IDBFactory()
  t.onTestFinished(() => {
    delete navigator.storage
    delete globalThis.indexedDB
  })
  const password = 'test-only-password-for-fixtures'
  const setup = await createVaultSetup(password)
  const { vault, session } = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const profiles = ['A', 'B'].map((name) => ({ id: name, name, categories: ['Home'] }))
  const makeCard = (id) => ({
    id,
    title: id,
    owner: id,
    tone: 'blue',
    fields: [
      {
        id: 'field-' + id,
        label: 'Label',
        value: 'Example',
        attachments: [
          {
            id: 'attachment-' + id,
            name: 'image.png',
            size: 3,
            mimeType: 'image/png',
            dataUrl: 'data:image/png;base64,AQID',
          },
        ],
      },
    ],
  })
  const data = {
    profileName: 'A',
    directory: { activeId: 'A', profiles },
    wallets: profiles.map(({ id }) => ({
      ...makeCard('card-' + id),
      profileId: id,
      subcards: [makeCard('child-' + id)],
    })),
    forms: [],
  }
  await saveEncryptedAppData(data, session, vault)
  const backup = await exportEncryptedBackup(session)
  estimate.usage = 100000
  await assert.rejects(saveEncryptedAppData({ ...data, profileName: 'longer name' }, session), {
    name: 'StorageLimitError',
  })
  assert.equal((await loadEncryptedAppData(session)).profileName, 'A')
  const reduced = { ...data, wallets: [] }
  await saveEncryptedAppData(reduced, session)
  await assert.rejects(restoreEncryptedBackup(backup, session, vault.id), {
    name: 'StorageLimitError',
  })
  assert.equal((await loadEncryptedAppData(session)).wallets.length, 0)
  estimate.usage = estimate.quota
  await assert.rejects(saveEncryptedAppData(data, session), { name: 'QuotaExceededError' })
  estimate.usage = 0
  const second = await unlockVault(vault, password)
  await assert.rejects(
    eraseVault({ ...session, vaultId: 'other', getDataKey: () => session.getDataKey() }),
    /changed/,
  )
  await eraseVault(session)
  assert.equal(session.isUnlocked, false)
  assert.equal(await loadVaultDescriptor(), null)
  await assert.rejects(saveEncryptedAppData(data, second), /changed/)
  await assert.rejects(saveVaultDescriptor(vault, second), /changed/)
  await assert.rejects(restoreEncryptedBackup(backup, second, vault.id), /changed/)
  await restoreEncryptedBackup(backup, second)
  const restored = await loadEncryptedAppData(second)
  assert.deepEqual(restored.directory, data.directory)
  assert.deepEqual(restored.wallets, data.wallets)
  second.lock()
})
