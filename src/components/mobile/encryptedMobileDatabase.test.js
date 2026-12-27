import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  loadEncryptedAppData,
  saveEncryptedAppData,
  saveVaultDescriptor,
} from './mobileDatabase.js'

const lockedSession = {
  vaultId: 'vault-test-123',
  isUnlocked: false,
  getDataKey() { throw new Error('Vault is locked') },
}

const unlockedWithoutKey = {
  vaultId: 'vault-test-123',
  isUnlocked: true,
  getDataKey() { return {} },
}

test('encrypted repository rejects locked sessions before touching storage', async () => {
  await assert.rejects(loadEncryptedAppData(lockedSession), /unlocked vault session/)
  await assert.rejects(
    saveEncryptedAppData({ wallets: [], forms: [], profileName: '' }, lockedSession),
    /unlocked vault session/,
  )
  await assert.rejects(
    saveVaultDescriptor({ id: 'vault-test-123', version: 1 }, lockedSession),
    /unlocked vault session/,
  )
})

test('encrypted repository validates the vault/session pairing', async () => {
  await assert.rejects(
    saveVaultDescriptor({ id: 'another-vault-123', version: 1 }, unlockedWithoutKey),
    /Invalid vault descriptor/,
  )
})

test('encrypted writes reject malformed data before opening IndexedDB', async () => {
  await assert.rejects(
    saveEncryptedAppData({ wallets: [{ id: 'bad' }], forms: [], profileName: '' }, unlockedWithoutKey),
    /Invalid vault data/,
  )
})
