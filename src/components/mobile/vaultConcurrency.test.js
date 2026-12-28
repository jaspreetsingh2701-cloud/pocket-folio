import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import {
  createVaultSetup,
  confirmVaultRecoveryKey,
  recoverVaultWithNewPassword,
  unlockVaultWithRecoveryKey,
} from '../../security/vaultLifecycle.js'
import {
  eraseVault,
  exportDraftBackup,
  exportEncryptedBackup,
  isVaultCurrent,
  loadEncryptedAppData,
  loadVaultDescriptor,
  saveEncryptedAppData,
  saveVaultDescriptor,
  vaultRevision,
  VaultConflictError,
  verifyEncryptedBackup,
} from './mobileDatabase.js'

const original = {
  wallets: [{ id: 'one', title: 'Home', owner: 'Sample', tone: 'green', fields: [] }],
  forms: [],
  profileName: 'Initial',
}
let setup, first, second

beforeAll(async () => {
  setup = await createVaultSetup('Synthetic passphrase')
})

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  first = (await confirmVaultRecoveryKey(setup, setup.recoveryKey)).session
  await saveEncryptedAppData(original, first, setup.vault)
  second = await unlockVaultWithRecoveryKey(setup.vault, setup.recoveryKey)
  await loadEncryptedAppData(second, setup.vault)
})

afterEach(() => {
  first.lock()
  second.lock()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function request(operation) {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result)
    operation.onerror = () => reject(operation.error)
  })
}

test('a version 2 vault upgrades without rewriting data and rejects older clients', async () => {
  const source = await request(indexedDB.open('pocket-folio'))
  const records = await request(
    source.transaction('encryptedRecords').objectStore('encryptedRecords').getAll(),
  )
  source.close()
  vi.stubGlobal('indexedDB', new IDBFactory())
  const legacy = indexedDB.open('pocket-folio', 2)
  legacy.onupgradeneeded = () => {
    const db = legacy.result
    db.createObjectStore('vaults', { keyPath: 'id' }).put({ id: 'active', descriptor: setup.vault })
    const store = db.createObjectStore('encryptedRecords', { keyPath: 'recordId' })
    for (const record of records) store.put(record)
  }
  const oldTab = await request(legacy)
  await expect(loadVaultDescriptor()).rejects.toThrow(/blocked/)
  oldTab.close()
  expect((await loadEncryptedAppData(first)).profileName).toBe('Initial')
  await loadEncryptedAppData(second)
  expect(vaultRevision(first)).toBeNull()
  await saveEncryptedAppData({ ...original, profileName: 'Upgraded' }, first)
  await expect(saveEncryptedAppData(original, second)).rejects.toThrow(VaultConflictError)
  await expect(request(indexedDB.open('pocket-folio', 2))).rejects.toMatchObject({
    name: 'VersionError',
  })
  expect((await loadEncryptedAppData(first)).profileName).toBe('Upgraded')
})

test('exactly one simultaneous writer commits and a stale retry stays blocked', async () => {
  const results = await Promise.allSettled(
    [first, second].map((session, index) =>
      saveEncryptedAppData({ ...original, profileName: String(index) }, session),
    ),
  )
  const winner = results.findIndex((result) => result.status === 'fulfilled')
  expect(winner).toBeGreaterThanOrEqual(0)
  expect(results[1 - winner].reason).toBeInstanceOf(VaultConflictError)
  const stale = [first, second][1 - winner]
  expect(await isVaultCurrent(stale)).toBe(false)
  await expect(saveEncryptedAppData(original, stale)).rejects.toThrow(VaultConflictError)
  expect((await loadEncryptedAppData(stale)).profileName).toBe(String(winner))
  expect(await isVaultCurrent(stale)).toBe(true)
})

test('a deleted card cannot be resurrected by save, erase or a previously verified restore', async () => {
  const checked = await verifyEncryptedBackup(await exportEncryptedBackup(first), second)
  await saveEncryptedAppData({ ...original, wallets: [] }, first)
  await expect(saveEncryptedAppData(original, second)).rejects.toThrow(VaultConflictError)
  await expect(eraseVault(second)).rejects.toThrow(VaultConflictError)
  await expect(exportEncryptedBackup(second)).rejects.toThrow(VaultConflictError)
  await expect(checked.restore(second)).rejects.toThrow(VaultConflictError)
  expect((await loadEncryptedAppData(first)).wallets).toEqual([])
})

test('restoring the same backup gives the vault a fresh local revision', async () => {
  const copy = await exportEncryptedBackup(first)
  expect(copy).not.toContain(vaultRevision(first))
  const verified = await verifyEncryptedBackup(copy, first)
  await verified.restore(first)
  await expect(saveEncryptedAppData(original, second)).rejects.toThrow(VaultConflictError)
  expect(await isVaultCurrent(first)).toBe(true)
})

test('a stale unlock cannot roll back a password change', async () => {
  const changed = await recoverVaultWithNewPassword(
    setup.vault,
    setup.recoveryKey,
    'New test passphrase',
  )
  await loadEncryptedAppData(changed.session, setup.vault)
  await saveVaultDescriptor(changed.vault, changed.session)
  await expect(saveVaultDescriptor(setup.vault, first)).rejects.toThrow(VaultConflictError)
  await expect(loadEncryptedAppData(second, setup.vault)).rejects.toThrow(VaultConflictError)
  expect(await loadVaultDescriptor()).toEqual(changed.vault)
  changed.session.lock()
})

test.each(['abort', 'throw'])(
  'an interrupted transaction (%s) preserves the snapshot and allows retry',
  async (failure) => {
    const before = vaultRevision(first)
    const put = IDBObjectStore.prototype.put
    const fail = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (...args) {
      const result = put.apply(this, args)
      if (this.name === 'encryptedRecords') {
        if (failure === 'throw') throw new Error('Could not queue request')
        this.transaction.abort()
      }
      return result
    })
    await expect(
      saveEncryptedAppData({ ...original, profileName: 'Interrupted' }, first),
    ).rejects.toThrow()
    fail.mockRestore()
    expect(vaultRevision(first)).toBe(before)
    expect((await loadEncryptedAppData(second)).profileName).toBe('Initial')
    await saveEncryptedAppData({ ...original, profileName: 'Retry' }, first)
    expect((await loadEncryptedAppData(second)).profileName).toBe('Retry')
  },
)

test('the encrypted conflict copy keeps local attachments without changing storage', async () => {
  const attachment = {
    id: 'f',
    name: 'example.png',
    mimeType: 'image/png',
    size: 3,
    dataUrl: 'data:image/png;base64,AQID',
  }
  const fields = [{ id: 'street', label: 'Street', value: 'Local only', attachments: [attachment] }]
  const draft = { ...original, wallets: [{ ...original.wallets[0], fields }] }
  await saveEncryptedAppData({ ...original, wallets: [] }, first)
  const copy = await exportDraftBackup(draft, setup.vault, second)
  expect(copy).not.toContain('Local only')
  expect(copy).not.toContain(attachment.dataUrl)
  const checked = await verifyEncryptedBackup(copy, second)
  expect(checked.summary.files).toBe(1)
  expect((await loadEncryptedAppData(first)).wallets).toEqual([])
  await checked.restore(first)
  expect((await loadEncryptedAppData(second)).wallets[0].fields).toEqual(fields)
})
