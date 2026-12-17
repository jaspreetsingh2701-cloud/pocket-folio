import test from 'node:test'
import assert from 'node:assert/strict'
import { parseEncryptedBackup } from './mobileDatabase.js'

const descriptor = {
  version: 1,
  id: 'vault-test-123',
  passwordEnvelope: { wrappedKey: { vaultId: 'vault-test-123' } },
  recovery: {
    salt: 'c2FsdA',
    wrappedKey: { vaultId: 'vault-test-123', kind: 'recovery' },
  },
}
const validArchive = {
  format: 'pocket-folio-encrypted-backup',
  formatVersion: 1,
  createdAt: '2026-12-16T00:00:00.000Z',
  vault: descriptor,
  records: [{ recordId: 'profile:name', vaultId: descriptor.id }],
}

test('backup parser accepts a supported versioned archive structure', () => {
  const parsed = parseEncryptedBackup(JSON.stringify(validArchive))
  assert.equal(parsed.formatVersion, 1)
  assert.equal(parsed.vault.id, descriptor.id)
  assert.equal(parsed.records.length, 1)
})

test('backup parser accepts the new binary-attachment backup version', () => {
  const parsed = parseEncryptedBackup(JSON.stringify({ ...validArchive, formatVersion: 2 }))
  assert.equal(parsed.formatVersion, 2)
})

test('backup parser rejects malformed JSON and unsupported formats', () => {
  assert.throws(() => parseEncryptedBackup('{'), /valid JSON/)
  assert.throws(() => parseEncryptedBackup(JSON.stringify({ ...validArchive, formatVersion: 3 })), /Unsupported backup/)
})

test('backup parser rejects invalid vault metadata and empty records', () => {
  assert.throws(() => parseEncryptedBackup(JSON.stringify({
    ...validArchive, vault: { ...descriptor, id: 'different-id' },
  })), /invalid vault descriptor/)
  assert.throws(() => parseEncryptedBackup(JSON.stringify({ ...validArchive, records: [] })), /invalid record collection/)
})


