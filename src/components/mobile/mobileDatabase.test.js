import { test } from 'vitest'
import assert from 'node:assert/strict'
import { loadAppData, saveAppData } from './mobileDatabase.js'

test('rejects gracefully when IndexedDB is unavailable', async () => {
  const original = globalThis.indexedDB
  try {
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: undefined })
    await assert.rejects(
      loadAppData({ storage: undefined, defaultWallets: [] }),
      /IndexedDB is unavailable/,
    )
    await assert.rejects(
      saveAppData({ wallets: [], forms: [], profileName: '' }),
      /IndexedDB is unavailable/,
    )
  } finally {
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: original })
  }
})
