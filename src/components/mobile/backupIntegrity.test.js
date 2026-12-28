import { beforeAll, afterAll, test, expect, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import {
  createVaultSetup,
  confirmVaultRecoveryKey,
  unlockVault,
  unlockVaultWithRecoveryKey,
} from '../../security/vaultLifecycle.js'
import { encryptJson } from '../../security/crypto.js'
import {
  exportEncryptedBackup,
  parseEncryptedBackup,
  restoreEncryptedBackup,
  verifyEncryptedBackup,
  loadEncryptedAppData,
  saveEncryptedAppData,
  saveAppData,
  loadAppData,
} from './mobileDatabase.js'

let session, archive, vault, recoveryKey
const sample = {
  id: 'sample',
  name: 'test.png',
  mimeType: 'image/png',
  size: 3,
  dataUrl: 'data:image/png;base64,AQID',
}
const card = {
  id: 'starter',
  title: 'Home',
  tone: 'green',
  owner: 'Test',
  fields: [{ id: 'one', label: 'Street', value: 'Synthetic lane', attachments: [sample] }],
}
beforeAll(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const setup = await createVaultSetup('Example passphrase for tests')
  const unlocked = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  recoveryKey = setup.recoveryKey
  session = unlocked.session
  vault = unlocked.vault
  await saveEncryptedAppData({ wallets: [card], forms: [], profileName: 'Source' }, session, vault)
  const serialized = await exportEncryptedBackup(session)
  expect(serialized).not.toContain('Synthetic lane')
  expect(serialized).not.toContain(sample.dataUrl)
  archive = parseEncryptedBackup(serialized)
  await saveEncryptedAppData({ wallets: [card], forms: [], profileName: 'Keep me' }, session)
})
afterAll(() => {
  session?.lock()
  vi.unstubAllGlobals()
})

test.each([
  ['empty', []],
  ['missing records', null],
  ['excessive records', Array(10001).fill(null)],
])('rejects %s during import', (_, records) => {
  expect(() => parseEncryptedBackup(JSON.stringify({ ...archive, records }))).toThrow(
    /record collection/,
  )
})
test.each(['', undefined, null])('refuses missing input (%#)', (input) => {
  expect(() => parseEncryptedBackup(input)).toThrow(/empty/)
})
test.each([
  ['repeated record', (rows) => [...rows, rows[0]]],
  ['foreign vault', (rows) => [{ ...rows[0], vaultId: 'not-this-vault' }, ...rows.slice(1)]],
  ['missing profile', (rows) => rows.filter((r) => r.recordId !== 'profile:name')],
  ['detached file', (rows) => rows.filter((r) => !r.recordId.startsWith('wallet:'))],
  ['missing file', (rows) => rows.filter((r) => !r.binary)],
  [
    'invalid binary kind',
    (rows) => [{ ...rows[0], recordId: 'other', binary: true }, ...rows.slice(1)],
  ],
  ['invalid identifier', (rows) => [{ ...rows[0], recordId: 'x'.repeat(257) }, ...rows.slice(1)]],
  ['missing record', (rows) => [null, ...rows]],
  ['corrupt attachment', (rows) => rows.map((r) => (r.binary ? { ...r, ciphertext: 'AQ' } : r))],
])('rejects %s without replacing active data', async (_, mutate) => {
  const data = JSON.stringify({ ...archive, records: mutate(archive.records) })
  await expect(restoreEncryptedBackup(data, session, session)).rejects.toThrow()
  const active = await loadEncryptedAppData(session)
  expect(active.profileName).toBe('Keep me')
  expect(active.wallets[0].fields[0].attachments[0].dataUrl).toBe(sample.dataUrl)
})

test('rejects authenticated but unsupported record types before writing', async () => {
  const unsupported = await encryptJson('Sample', session.getDataKey(), {
    vaultId: vault.id,
    recordId: 'unknown:record',
  })
  const data = JSON.stringify({ ...archive, records: [...archive.records, unsupported] })
  await expect(restoreEncryptedBackup(data, session, session)).rejects.toThrow(/mismatched/)
  expect((await loadEncryptedAppData(session)).profileName).toBe('Keep me')
})

test('a different session cannot restore a backup for this vault', async () => {
  await expect(
    restoreEncryptedBackup(JSON.stringify(archive), {
      ...session,
      vaultId: 'another-vault',
      getDataKey: () => session.getDataKey(),
    }),
  ).rejects.toThrow(/Unlock the vault/)
})

test('checking a backup is read-only and first setup cannot overwrite another tab', async () => {
  const verified = await verifyEncryptedBackup(JSON.stringify(archive), session)
  expect(verified.summary).toEqual({
    profiles: 1,
    cards: 1,
    files: 1,
    forms: 0,
    hasInventory: true,
  })
  await expect(verified.restore()).rejects.toThrow(/changed/)
  expect((await loadEncryptedAppData(session)).profileName).toBe('Keep me')
})

test.each([
  ['missing inventory', { inventory: undefined }],
  ['downgrade', { formatVersion: 2 }],
  ['wrong inventory', { inventory: { recordId: 'other' } }],
  ['altered date', { createdAt: '2000-01-01' }],
])('rejects %s', async (_, change) => {
  await expect(
    verifyEncryptedBackup(JSON.stringify({ ...archive, ...change }), session),
  ).rejects.toThrow()
})

test('rejects a valid encrypted record from another revision of the same vault', async () => {
  const current = parseEncryptedBackup(await exportEncryptedBackup(session))
  const name = current.records.find((r) => r.recordId === 'profile:name')
  const records = archive.records.map((r) => (r.recordId === name.recordId ? name : r))
  await expect(
    verifyEncryptedBackup(JSON.stringify({ ...archive, records }), session),
  ).rejects.toThrow(/inventory/)
})

test('rejects removal of a complete card and all its files', async () => {
  const records = archive.records.filter((r) => !r.binary && !r.recordId.startsWith('wallet:'))
  await expect(
    verifyEncryptedBackup(JSON.stringify({ ...archive, records }), session),
  ).rejects.toThrow(/inventory/)
})

test.each([1, 2])('version %i only verifies the records present', async (formatVersion) => {
  const legacy = JSON.stringify({ ...archive, formatVersion, inventory: undefined })
  expect((await verifyEncryptedBackup(legacy, session)).summary.hasInventory).toBe(false)
})

test('a discarded verification session cannot write', async () => {
  const other = await unlockVaultWithRecoveryKey(vault, recoveryKey)
  const checked = await verifyEncryptedBackup(JSON.stringify(archive), other)
  other.lock()
  await expect(checked.restore(session)).rejects.toThrow(/unlocked/)
})

test('recovery sets a new password without changing the original backup', async () => {
  const incoming = await unlockVaultWithRecoveryKey(vault, recoveryKey)
  const verified = await verifyEncryptedBackup(JSON.stringify(archive), incoming)
  await expect(verified.restore(session, 'short')).rejects.toThrow(/longer/)
  const restored = await verified.restore(session, 'New test passphrase')
  incoming.lock()
  await expect(unlockVault(restored, 'Example passphrase for tests')).rejects.toThrow()
  const reopened = await unlockVault(restored, 'New test passphrase')
  expect((await loadEncryptedAppData(reopened)).profileName).toBe('Source')
  reopened.lock()
  const original = await unlockVault(archive.vault, 'Example passphrase for tests')
  original.lock()
})

test('legacy card-level attachments restore to the Documents detail', async () => {
  await loadEncryptedAppData(session)
  const legacy = { ...card, fields: [], attachments: [sample] }
  await saveEncryptedAppData({ wallets: [legacy], forms: [], profileName: 'Legacy' }, session)
  const backup = await exportEncryptedBackup(session)
  await restoreEncryptedBackup(backup, session, session)
  const [restored] = (await loadEncryptedAppData(session)).wallets
  expect(restored.fields[0]).toMatchObject({ label: 'Documents', attachments: [sample] })
  expect(restored.attachments).toBeUndefined()
})

test('legacy migration tolerates a blocked preference store and replaces old entries', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const storage = {
    getItem() {
      throw new Error('Storage blocked')
    },
  }
  const empty = await loadAppData({ storage, defaultWallets: [] })
  expect(empty.profileName).toBe('')
  await saveAppData({ wallets: [card], forms: [], profileName: 'Migration' })
  const restored = await loadAppData({ storage, defaultWallets: [] })
  expect(restored.wallets).toHaveLength(1)
  expect(restored.profileName).toBe('Migration')
})
