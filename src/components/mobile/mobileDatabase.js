const DATABASE_NAME = 'pocket-folio'
const DATABASE_VERSION = 1
const STORES = { wallets: 'wallets', forms: 'forms', settings: 'settings' }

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
