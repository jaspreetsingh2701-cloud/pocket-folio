import { decryptJson, encryptJson } from '../../security/crypto.js'

const DATABASE_NAME = 'pocket-folio'
const DATABASE_VERSION = 2
const STORES = { wallets: 'wallets', forms: 'forms', settings: 'settings', vaults: 'vaults', encryptedRecords: 'encryptedRecords' }

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('IndexedDB is unavailable in this browser'))
      return
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORES.wallets)) {
        database.createObjectStore(STORES.wallets, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.forms)) {
        database.createObjectStore(STORES.forms, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.settings)) {
        database.createObjectStore(STORES.settings, { keyPath: 'key' })
      }
      if (!database.objectStoreNames.contains(STORES.vaults)) {
        database.createObjectStore(STORES.vaults, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.encryptedRecords)) {
        database.createObjectStore(STORES.encryptedRecords, { keyPath: 'recordId' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open Pocket Folio database'))
    request.onblocked = () => reject(new Error('Pocket Folio database upgrade is blocked by another tab'))
  })
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'))
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'))
  })
}

function readLegacy(storage, key, fallback, validate) {
  try {
    const raw = storage?.getItem(key)
    if (!raw) return fallback
    const value = JSON.parse(raw)
    return Array.isArray(value) && value.every(validate) ? value : fallback
  } catch {
    return fallback
  }
}

function isWallet(value) {
  return value && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.owner === 'string' && typeof value.tone === 'string'
    && Array.isArray(value.fields)
    && value.fields.every((field) => field && typeof field.id === 'string'
      && typeof field.label === 'string' && typeof field.value === 'string')
}

function isForm(value) {
  return value && typeof value.id === 'string' && typeof value.name === 'string'
    && Array.isArray(value.fieldIds) && value.fieldIds.every((id) => typeof id === 'string')
    && Array.isArray(value.customFields)
}

export async function loadAppData({ storage, defaultWallets }) {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(Object.values(STORES), 'readwrite')
    const walletStore = transaction.objectStore(STORES.wallets)
    const formStore = transaction.objectStore(STORES.forms)
    const settingsStore = transaction.objectStore(STORES.settings)
    const [savedWallets, savedForms, savedName, migration] = await Promise.all([
      requestResult(walletStore.getAll()),
      requestResult(formStore.getAll()),
      requestResult(settingsStore.get('profileName')),
      requestResult(settingsStore.get('legacyMigrationV1')),
    ])

    let wallets = savedWallets.filter(isWallet)
    let forms = savedForms.filter(isForm)
    let profileName = typeof savedName?.value === 'string' ? savedName.value : ''

    if (!migration) {
      if (wallets.length === 0) {
        wallets = readLegacy(storage, 'pocket-folio-cards-v2', defaultWallets, isWallet)
        wallets.forEach((wallet) => walletStore.put(wallet))
      }
      if (forms.length === 0) {
        forms = readLegacy(storage, 'pocket-folio-forms-v1', [], isForm)
        forms.forEach((form) => formStore.put(form))
      }
      if (!profileName) {
        try {
          profileName = storage?.getItem('pocket-folio-profile-name-v1')?.trim().slice(0, 40) ?? ''
        } catch {
          profileName = ''
        }
      }
      settingsStore.put({ key: 'legacyMigrationV1', value: true })
      if (profileName) settingsStore.put({ key: 'profileName', value: profileName })
    }

    await transactionDone(transaction)
    return { wallets: wallets.length ? wallets : defaultWallets, forms, profileName }
  } finally {
    database.close()
  }
}

export async function saveAppData({ wallets, forms, profileName }) {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(Object.values(STORES), 'readwrite')
    const walletStore = transaction.objectStore(STORES.wallets)
    const formStore = transaction.objectStore(STORES.forms)
    const settingsStore = transaction.objectStore(STORES.settings)
    walletStore.clear()
    formStore.clear()
    wallets.forEach((wallet) => walletStore.put(wallet))
    forms.forEach((form) => formStore.put(form))
    settingsStore.put({ key: 'legacyMigrationV1', value: true })
    settingsStore.put({ key: 'profileName', value: profileName })
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}


// Encrypted repository APIs. The legacy loadAppData/saveAppData APIs above
// remain for compatibility and still store plaintext; new vault flows must use
// these APIs exclusively after a vault has been created and unlocked.

function assertUnlockedSession(session) {
  if (!session || session.isUnlocked !== true || typeof session.getDataKey !== 'function'
    || typeof session.vaultId !== 'string') {
    throw new Error('An unlocked vault session is required')
  }
  return session.getDataKey()
}

function assertEncryptedWallet(value) {
  return isWallet(value) && value.fields.every((field) =>
    field.sensitive === undefined || typeof field.sensitive === 'boolean')
}

function assertEncryptedForm(value) {
  return isForm(value) && value.customFields.every((field) =>
    field && typeof field.id === 'string' && typeof field.label === 'string'
      && typeof field.value === 'string')
}

function buildEncryptedRecords(data, session, dataKey) {
  if (!data || !Array.isArray(data.wallets) || !data.wallets.every(assertEncryptedWallet)
    || !Array.isArray(data.forms) || !data.forms.every(assertEncryptedForm)
    || typeof data.profileName !== 'string') {
    throw new Error('Invalid vault data; nothing was saved')
  }
  const records = [
    ...data.wallets.map((wallet) => ({ recordId: `wallet:${wallet.id}`, value: wallet })),
    ...data.forms.map((form) => ({ recordId: `form:${form.id}`, value: form })),
    { recordId: 'profile:name', value: data.profileName },
  ]
  return Promise.all(records.map(async ({ recordId, value }) => ({
    ...await encryptJson(value, dataKey, { vaultId: session.vaultId, recordId }),
  })))
}

export async function saveVaultDescriptor(vault, session) {
  assertUnlockedSession(session)
  if (!vault || typeof vault.id !== 'string' || vault.version !== 1 || session.vaultId !== vault.id) {
    throw new Error('Invalid vault descriptor')
  }
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORES.vaults, 'readwrite')
    transaction.objectStore(STORES.vaults).put({ id: 'active', descriptor: vault })
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}

export async function loadVaultDescriptor() {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORES.vaults, 'readonly')
    const request = transaction.objectStore(STORES.vaults).get('active')
    const [saved] = await Promise.all([requestResult(request), transactionDone(transaction)])
    return saved?.descriptor ?? null
  } finally {
    database.close()
  }
}

export async function saveEncryptedAppData(data, session) {
  const dataKey = assertUnlockedSession(session)
  // Complete all crypto work before opening the transaction: IndexedDB
  // transactions can become inactive while awaiting Web Crypto operations.
  const encryptedRecords = await buildEncryptedRecords(data, session, dataKey)
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORES.encryptedRecords, 'readwrite')
    const store = transaction.objectStore(STORES.encryptedRecords)
    store.clear()
    encryptedRecords.forEach((record) => store.put(record))
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}

export async function loadEncryptedAppData(session) {
  const dataKey = assertUnlockedSession(session)
  const database = await openDatabase()
  let encryptedRecords
  try {
    const transaction = database.transaction(STORES.encryptedRecords, 'readonly')
    const request = transaction.objectStore(STORES.encryptedRecords).getAll()
    const results = await Promise.all([requestResult(request), transactionDone(transaction)])
    encryptedRecords = results[0]
  } finally {
    database.close()
  }

  const values = await Promise.all(encryptedRecords.map(async (record) => {
    if (!record || typeof record.recordId !== 'string') {
      throw new Error('Encrypted vault contains an invalid record')
    }
    const value = await decryptJson(record, dataKey)
    return { recordId: record.recordId, value }
  }))
  const wallets = []
  const forms = []
  let profileName = ''
  for (const { recordId, value } of values) {
    if (recordId.startsWith('wallet:') && assertEncryptedWallet(value)
      && recordId === `wallet:${value.id}`) wallets.push(value)
    else if (recordId.startsWith('form:') && assertEncryptedForm(value)
      && recordId === `form:${value.id}`) forms.push(value)
    else if (recordId === 'profile:name' && typeof value === 'string') profileName = value
    else throw new Error('Encrypted vault contains an invalid or mismatched record')
  }
  return { wallets, forms, profileName }
}


export async function clearLegacyAppData(storage) {
  const database = await openDatabase()
  try {
    const transaction = database.transaction([STORES.wallets, STORES.forms, STORES.settings], 'readwrite')
    transaction.objectStore(STORES.wallets).clear()
    transaction.objectStore(STORES.forms).clear()
    const settings = transaction.objectStore(STORES.settings)
    settings.delete('profileName')
    settings.put({ key: 'legacyMigrationV1', value: true })
    await transactionDone(transaction)
  } finally {
    database.close()
  }
  for (const key of ['pocket-folio-cards-v2', 'pocket-folio-forms-v1', 'pocket-folio-profile-name-v1']) {
    try { storage?.removeItem(key) } catch { /* Storage may be unavailable or read-only. */ }
  }
}
