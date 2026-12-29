import { checkStorageGrowth } from './storagePolicy.js'
import { wrapDataEncryptionKeyWithPassword } from '../../security/passwordKdf.js'
import { decryptBytes, decryptJson, encryptBytes, encryptJson } from '../../security/crypto.js'

const DATABASE_NAME = 'pocket-folio'
// Prevent older tabs from reopening this database for blind writes.
const DATABASE_VERSION = 3
const DEFAULT_CATEGORIES = ['Personal', 'Identity', 'Finance', 'Work', 'Documents']
const STORES = { wallets: 'wallets', forms: 'forms', settings: 'settings', vaults: 'vaults', encryptedRecords: 'encryptedRecords' }

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('IndexedDB is unavailable in this browser'))
      return
    }
    let blocked = false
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
    request.onsuccess = () => {
      const database = request.result
      if (blocked) return database.close()
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => reject(request.error ?? new Error('Could not open Pocket Vault database'))
    request.onblocked = () => {
      blocked = true
      reject(new Error('Pocket Vault database upgrade is blocked by another tab'))
    }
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
    transaction.onerror = (event) => reject(event.target.error ?? transaction.error ?? new Error('IndexedDB transaction failed'))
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
  if (value?.list !== undefined && (!value.list || typeof value.list.grouped !== 'boolean'
    || !Array.isArray(value.list.categories)
    || !value.list.categories.every((entry) => entry && typeof entry.name === 'string' && typeof entry.icon === 'string'))) return false
  const validFields = (fields) => Array.isArray(fields) && fields.every((field) =>
    field && typeof field.id === 'string' && typeof field.label === 'string'
      && typeof field.value === 'string'
      && (field.listItem === undefined || (field.listItem && typeof field.listItem.checked === 'boolean'
        && (field.listItem.note === undefined || typeof field.listItem.note === 'string')))
      && (field.type === undefined || ['input', 'textarea', 'radio', 'checkbox', 'date', 'number', 'email', 'tel', 'url', 'password'].includes(field.type))
      && (field.options === undefined || (Array.isArray(field.options)
        && field.options.every((option) => typeof option === 'string')))
      && validAttachments(field.attachments))
  const validAttachments = (attachments) => attachments === undefined || (Array.isArray(attachments)
    && attachments.every((attachment) => attachment && typeof attachment.id === 'string'
      && typeof attachment.name === 'string' && attachment.name.length > 0 && attachment.name.length <= 255
      && typeof attachment.mimeType === 'string' && typeof attachment.size === 'number'
      && Number.isFinite(attachment.size) && attachment.size >= 0 && attachment.size <= 20 * 1024 * 1024
      && (attachment.dataUrl === undefined || (typeof attachment.dataUrl === 'string' && attachment.dataUrl.startsWith('data:')))))
  const validSubcards = value?.subcards === undefined || (Array.isArray(value.subcards)
    && value.subcards.every((card) => card && typeof card.id === 'string'
      && typeof card.title === 'string' && typeof card.owner === 'string'
      && typeof card.tone === 'string' && validFields(card.fields)
      && validAttachments(card.attachments) && card.subcards === undefined))
  return value && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.owner === 'string' && typeof value.tone === 'string'
    && validFields(value.fields) && validAttachments(value.attachments) && validSubcards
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
    return { wallets: wallets.length ? wallets : defaultWallets, categories: DEFAULT_CATEGORIES, forms, profileName }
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


function dataUrlToBytes(dataUrl) {
  const comma = dataUrl.indexOf(',')
  if (comma < 0 || !dataUrl.slice(0, comma).includes(';base64')) throw new Error('Attachment data is not a base64 data URL')
  const binary = atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function bytesToDataUrl(bytes, mimeType) {
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return `data:${mimeType};base64,${btoa(binary)}`
}

function flattenWalletTree(wallets) {
  return wallets.flatMap((wallet) => [wallet, ...flattenWalletTree(wallet.subcards ?? [])])
}

function stripAttachmentPayload(attachment) {
  const metadata = { ...attachment }
  delete metadata.dataUrl
  return metadata
}

function stripAttachmentPayloads(wallet) {
  return {
    ...wallet,
    attachments: wallet.attachments?.map(stripAttachmentPayload),
    fields: wallet.fields.map((field) => ({
      ...field,
      attachments: field.attachments?.map(stripAttachmentPayload),
    })),
    subcards: wallet.subcards?.map(stripAttachmentPayloads),
  }
}

function validSchedule(items) {
  if (items === undefined) return true
  if (!Array.isArray(items)) return false
  const ids = new Set()
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id)
      || !['Appointment', 'Reminder'].includes(item.kind)
      || typeof item.title !== 'string' || !item.title.trim() || item.title.length > 100
      || typeof item.location !== 'string' || item.location.length > 500
      || (item.cardId !== undefined && typeof item.cardId !== 'string')
      || (item.listItemId !== undefined && (!item.cardId || typeof item.listItemId !== 'string' || !item.listItemId))
      || !Number.isSafeInteger(item.startsAt) || !Number.isFinite(new Date(item.startsAt).getTime())
      || !Number.isInteger(item.duration) || item.duration < 1 || item.duration > 1440
      || !Number.isInteger(item.alertMinutes) || item.alertMinutes < 0 || item.alertMinutes > 10080) return false
    ids.add(item.id)
  }
  return true
}

function validDirectory(directory, wallets, forms) {
  if (directory === undefined) return [...wallets, ...forms].every((item) => item.profileId === undefined)
  if (!directory || !Array.isArray(directory.profiles)) return false
  const ids = new Set()
  for (const profile of directory.profiles) {
    if (!profile || typeof profile.id !== 'string' || !profile.id || ids.has(profile.id)
      || !validSchedule(profile.schedule)
      || typeof profile.name !== 'string' || !Array.isArray(profile.categories)
      || !profile.categories.every((name) => typeof name === 'string' && name.trim() && name.length <= 40)) return false
    ids.add(profile.id)
  }
  return ids.has(directory.activeId) && [...wallets, ...forms].every((item) => ids.has(item.profileId))
}

async function buildEncryptedRecords(data, session, dataKey) {
  const categories = Array.isArray(data?.categories) ? data.categories : DEFAULT_CATEGORIES
  if (!data || !Array.isArray(data.wallets) || !data.wallets.every(assertEncryptedWallet)
    || !categories.every((category) => typeof category === 'string' && category.trim().length > 0 && category.length <= 40)
    || !Array.isArray(data.forms) || !data.forms.every(assertEncryptedForm)
    || !validDirectory(data.directory, data.wallets, data.forms)
    || typeof data.profileName !== 'string') {
    throw new Error('Invalid vault data; nothing was saved')
  }
  const records = [
    ...data.wallets.map((wallet, position) => ({
      recordId: `wallet:${wallet.id}`,
      value: { ...stripAttachmentPayloads(wallet), position },
    })),
    { recordId: 'categories:list', value: categories },
    ...data.forms.map((form, position) => ({ recordId: `form:${form.id}`, value: { ...form, position } })),
    ...(data.directory ? [{ recordId: 'profile:directory', value: data.directory }] : []),
    { recordId: 'profile:name', value: data.profileName },
  ]
  const jsonRecords = await Promise.all(records.map(async ({ recordId, value }) => ({
    ...await encryptJson(value, dataKey, { vaultId: session.vaultId, recordId }),
  })))
  return jsonRecords
}

export async function saveVaultDescriptor(vault, session) {
  assertUnlockedSession(session)
  if (!vault || typeof vault.id !== 'string' || vault.version !== 1 || session.vaultId !== vault.id) {
    throw new Error('Invalid vault descriptor')
  }
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORES.vaults, 'readwrite')
    await requireActiveVault(transaction, session)
    await commitVault(transaction, session, vault)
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

function collectAttachmentEntries(wallets) {
  const entries = []
  for (const wallet of flattenWalletTree(wallets)) {
    for (const field of wallet.fields) {
      for (const attachment of field.attachments ?? []) {
        entries.push({ recordId: `attachment:${wallet.id}:${field.id}:${attachment.id}`, attachment })
      }
    }
    for (const attachment of wallet.attachments ?? []) {
      entries.push({ recordId: `attachment:${wallet.id}:legacy-documents:${attachment.id}`, attachment })
    }
  }
  return entries
}

// Revisions belong to local snapshots, never to portable backup files.
// A null revision represents a vault created before database version 3.
const revisions = new WeakMap()

export class VaultConflictError extends Error {
  constructor() {
    super('The active vault changed. Review your edits before reloading.')
  }
}

export function vaultRevision(session) {
  return revisions.get(session)
}

function matchesSnapshot(active, session) {
  if (!session) return !active
  return active?.descriptor.id === session.vaultId && revisions.get(session) === (active.revision ?? null)
}

async function requireActiveVault(transaction, session) {
  const active = await requestResult(transaction.objectStore(STORES.vaults).get('active'))
  if (session) assertUnlockedSession(session)
  if (!matchesSnapshot(active, session)) throw new VaultConflictError()
  return active?.descriptor
}

async function commitVault(transaction, session, descriptor, records) {
  assertUnlockedSession(session)
  const revision = crypto.randomUUID()
  try {
    transaction.objectStore(STORES.vaults).put({ id: 'active', descriptor, revision })
    if (records) {
      const store = transaction.objectStore(STORES.encryptedRecords)
      store.clear()
      for (const record of records) store.put(record)
    }
  } catch (error) {
    // A synchronous failure while queuing requests must also roll back clear().
    if (transaction.error === null) {
      try { transaction.abort() } catch { /* Already aborted */ }
    }
    throw error
  }
  await transactionDone(transaction)
  revisions.set(session, revision)
}

export async function isVaultCurrent(session) {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORES.vaults, 'readonly')
    const active = await requestResult(transaction.objectStore(STORES.vaults).get('active'))
    return matchesSnapshot(active, session)
  } finally {
    database.close()
  }
}

export async function eraseVault(session) {
  assertUnlockedSession(session)
  const database = await openDatabase()
  try {
    const transaction = database.transaction(Object.values(STORES), 'readwrite')
    await requireActiveVault(transaction, session)
    for (const name of Object.values(STORES)) transaction.objectStore(name).clear()
    await transactionDone(transaction)
    session.lock()
  } finally {
    database.close()
  }
}

export async function saveEncryptedAppData(data, session, newVault) {
  const dataKey = assertUnlockedSession(session)
  const jsonRecords = await buildEncryptedRecords(data, session, dataKey)
  const database = await openDatabase()
  try {
    const readTransaction = database.transaction(STORES.encryptedRecords, 'readonly')
    const existing = await Promise.all([
      requestResult(readTransaction.objectStore(STORES.encryptedRecords).getAll()),
      transactionDone(readTransaction),
    ]).then((results) => results[0])
    const attachmentRecords = await encryptAttachments(data, session, dataKey, existing)
    const records = [...jsonRecords, ...attachmentRecords]
    await checkStorageGrowth(existing, records)
    assertUnlockedSession(session)
    if (newVault && (newVault.id !== session.vaultId || newVault.version !== 1)) throw new Error('Invalid vault descriptor')
    const writeTransaction = database.transaction([STORES.encryptedRecords, STORES.vaults], 'readwrite')
    const active = await requireActiveVault(writeTransaction, newVault ? undefined : session)
    await commitVault(writeTransaction, session, newVault ?? active, records)
  } finally {
    database.close()
  }
}

async function encryptAttachments(data, session, dataKey, existing = []) {
  const byId = new Map(existing.filter(record => record.binary).map(record => [record.recordId, record]))
  return Promise.all(collectAttachmentEntries(data.wallets).map(({ recordId, attachment }) => {
    const saved = byId.get(recordId)
    if (saved) return saved
    if (typeof attachment.dataUrl !== 'string') throw new Error('Missing attachment data')
    return encryptBytes(dataUrlToBytes(attachment.dataUrl), dataKey, { vaultId: session.vaultId, recordId })
  }))
}

export async function loadEncryptedAppData(session, expectedDescriptor, draftRevision) {
  const dataKey = assertUnlockedSession(session)
  const database = await openDatabase()
  let encryptedRecords
  let active
  try {
    // Pair the revision with exactly the records this tab decrypted.
    const transaction = database.transaction([STORES.vaults, STORES.encryptedRecords], 'readonly')
    const snapshot = await Promise.all([
      requestResult(transaction.objectStore(STORES.vaults).get('active')),
      requestResult(transaction.objectStore(STORES.encryptedRecords).getAll()),
      transactionDone(transaction),
    ])
    active = snapshot[0]
    encryptedRecords = snapshot[1]
    if (active?.descriptor.id !== session.vaultId
      || (expectedDescriptor && JSON.stringify(active.descriptor) !== JSON.stringify(expectedDescriptor))) {
      throw new VaultConflictError()
    }
  } finally {
    database.close()
  }

  if (!encryptedRecords.length) throw new Error('No encrypted vault records found')
  const attachmentBytes = new Map()
  const values = await Promise.all(encryptedRecords.map(async (record) => {
    if (!record || typeof record.recordId !== 'string') throw new Error('Encrypted vault contains an invalid record')
    if (record.binary === true) {
      if (!record.recordId.startsWith('attachment:')) throw new Error('Encrypted vault contains an unknown binary record')
      attachmentBytes.set(record.recordId, await decryptBytes(record, dataKey))
      return null
    }
    const value = await decryptJson(record, dataKey)
    return { recordId: record.recordId, value, binary: false }
  }))
  const wallets = []
  const forms = []
  let directory
  let categories = [...DEFAULT_CATEGORIES]
  let profileName = ''
  for (const item of values) {
    if (!item) continue
    const { recordId, value } = item
    if (recordId.startsWith('wallet:') && assertEncryptedWallet(value) && recordId === `wallet:${value.id}`) wallets.push(value)
    else if (recordId.startsWith('form:') && assertEncryptedForm(value) && recordId === `form:${value.id}`) forms.push(value)
    else if (recordId === 'profile:directory') directory = value
    else if (recordId === 'categories:list' && Array.isArray(value) && value.every((category) => typeof category === 'string' && category.trim().length > 0 && category.length <= 40)) categories = [...new Set(value)]
    else if (recordId === 'profile:name' && typeof value === 'string') profileName = value
    else throw new Error('Encrypted vault contains an invalid or mismatched record')
  }

  if (!validDirectory(directory, wallets, forms)) throw new Error('Invalid vault profiles')
  forms.sort((a, b) => (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER))
  for (const form of forms) delete form.position

  // IndexedDB returns records in key order. Older records have no saved position.
  wallets.sort((a, b) => (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER))
  for (const wallet of wallets) delete wallet.position

  for (const wallet of flattenWalletTree(wallets)) {
    wallet.fields = wallet.fields.map((field) => ({
      ...field,
      attachments: (field.attachments ?? []).map((attachment) => {
        const recordId = `attachment:${wallet.id}:${field.id}:${attachment.id}`
        const bytes = attachmentBytes.get(recordId)
        if (!bytes) {
          if (typeof attachment.dataUrl === 'string') return attachment
          throw new Error(`Encrypted attachment is missing: ${attachment.name}`)
        }
        attachmentBytes.delete(recordId)
        return { ...attachment, dataUrl: bytesToDataUrl(bytes, attachment.mimeType) }
      }),
    }))
    if (wallet.attachments?.length) {
      const legacyField = {
        id: 'legacy-documents',
        label: 'Documents',
        value: '',
        attachments: wallet.attachments.map((attachment) => {
          const recordId = `attachment:${wallet.id}:legacy-documents:${attachment.id}`
          const bytes = attachmentBytes.get(recordId)
          if (!bytes) {
            if (typeof attachment.dataUrl === 'string') return attachment
            throw new Error(`Encrypted attachment is missing: ${attachment.name}`)
          }
          attachmentBytes.delete(recordId)
          return { ...attachment, dataUrl: bytesToDataUrl(bytes, attachment.mimeType) }
        }),
      }
      wallet.fields = [...wallet.fields, legacyField]
      delete wallet.attachments
    }
  }
  if (attachmentBytes.size) throw new Error('Encrypted vault contains orphaned attachments')
  // Unlocking an unsaved draft must never promote it to the current revision.
  revisions.set(session, draftRevision === undefined ? active.revision ?? null : draftRevision)
  return { wallets, categories, forms, profileName, directory }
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


const BACKUP_FORMAT = 'pocket-folio-encrypted-backup'
const BACKUP_VERSION = 3
const INVENTORY_ID = 'backup:inventory'
const MAX_BACKUP_BYTES = 250 * 1024 * 1024
const MAX_BACKUP_RECORDS = 10000

function assertBackupDescriptor(vault) {
  if (!vault || vault.version !== 1 || typeof vault.id !== 'string'
    || vault.id.length < 8 || vault.id.length > 128
    || vault.passwordEnvelope?.wrappedKey?.vaultId !== vault.id
    || vault.recovery?.wrappedKey?.vaultId !== vault.id
    || vault.recovery?.wrappedKey?.kind !== 'recovery'
    || typeof vault.recovery?.salt !== 'string') {
    throw new Error('Backup contains an invalid vault descriptor')
  }
}

async function validateBackupRecords(records, session) {
  if (!Array.isArray(records) || records.length === 0 || records.length > MAX_BACKUP_RECORDS) {
    throw new Error('Backup contains an invalid record collection')
  }
  const dataKey = assertUnlockedSession(session)
  const seen = new Set()
  const wallets = []
  const forms = []
  const actualBinaryIds = new Set()
  let directory
  let profileFound = false
  let categoriesFound = false
  // Avoid decrypting every attachment into memory at once on phones.
  for (const record of records) {
    const recordId = record?.recordId
    if (typeof recordId !== 'string' || record.vaultId !== session.vaultId
      || recordId.length > 256 || seen.has(recordId)) {
      throw new Error('Backup contains an invalid or duplicate record')
    }
    seen.add(recordId)
    if (record.binary === true) {
      if (!recordId.startsWith('attachment:')) throw new Error('Backup contains an unknown binary record')
      await decryptBytes(record, dataKey)
      actualBinaryIds.add(recordId)
      continue
    }
    const value = await decryptJson(record, dataKey)
    if (recordId.startsWith('wallet:') && assertEncryptedWallet(value)
      && recordId === `wallet:${value.id}`) wallets.push(value)
    else if (recordId.startsWith('form:') && assertEncryptedForm(value)
      && recordId === `form:${value.id}`) forms.push(value)
    else if (recordId === 'profile:directory') directory = value
    else if (recordId === 'categories:list' && Array.isArray(value) && value.every((category) => typeof category === 'string' && category.trim().length > 0 && category.length <= 40) && !categoriesFound) categoriesFound = true
    else if (recordId === 'profile:name' && typeof value === 'string' && !profileFound) profileFound = true
    else throw new Error('Backup contains an invalid or mismatched record')
  }
  if (!validDirectory(directory, wallets, forms)) throw new Error('Invalid backup profiles')
  const expectedBinaryIds = new Set()
  const cards = flattenWalletTree(wallets)
  let files = 0
  for (const wallet of cards) {
    for (const field of wallet.fields) {
      for (const attachment of field.attachments ?? []) {
        files++
        if (typeof attachment.dataUrl !== 'string') expectedBinaryIds.add(`attachment:${wallet.id}:${field.id}:${attachment.id}`)
      }
    }
    for (const attachment of wallet.attachments ?? []) {
      files++
      if (typeof attachment.dataUrl !== 'string') expectedBinaryIds.add(`attachment:${wallet.id}:legacy-documents:${attachment.id}`)
    }
  }
  if (expectedBinaryIds.size !== actualBinaryIds.size
    || [...expectedBinaryIds].some((recordId) => !actualBinaryIds.has(recordId))) {
    throw new Error('Backup attachment records do not match their field metadata')
  }
  if (!profileFound) throw new Error('Backup is missing the profile record')
  return {
    profiles: directory?.profiles.length ?? 1,
    cards: cards.length,
    forms: forms.length,
    files,
  }
}

// Each record already authenticates its contents. Bind the exact set of record
// revisions to this export so dropping a whole card or swapping versions fails.
function backupInventory({ formatVersion, createdAt, vault, records }) {
  return {
    formatVersion, createdAt, vault,
    entries: records.map(({ recordId, nonce, binary }) => [recordId, nonce, binary === true]),
  }
}

export async function exportEncryptedBackup(session) {
  assertUnlockedSession(session)
  const database = await openDatabase()
  let descriptor
  let records
  try {
    const transaction = database.transaction([STORES.vaults, STORES.encryptedRecords], 'readonly')
    const vaultRequest = transaction.objectStore(STORES.vaults).get('active')
    const recordsRequest = transaction.objectStore(STORES.encryptedRecords).getAll()
    const [savedVault, savedRecords] = await Promise.all([
      requestResult(vaultRequest), requestResult(recordsRequest), transactionDone(transaction),
    ]).then((results) => [results[0], results[1]])
    if (!matchesSnapshot(savedVault, session)) throw new VaultConflictError()
    descriptor = savedVault.descriptor
    records = savedRecords
  } finally {
    database.close()
  }
  return serializeBackup(descriptor, records, session)
}

// Never read a conflict copy's attachments from a newer or deleted card.
export async function exportDraftBackup(data, descriptor, session) {
  const key = assertUnlockedSession(session)
  const records = await buildEncryptedRecords(data, session, key)
  const attachments = await encryptAttachments(data, session, key)
  return serializeBackup(descriptor, [...records, ...attachments], session)
}

async function serializeBackup(descriptor, records, session) {
  assertBackupDescriptor(descriptor)
  if (descriptor.id !== session.vaultId) throw new Error('Unlocked session does not match the active vault')
  await validateBackupRecords(records, session)
  const archive = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    vault: descriptor,
    records,
  }
  archive.inventory = await encryptJson(backupInventory(archive), assertUnlockedSession(session), {
    vaultId: session.vaultId, recordId: INVENTORY_ID,
  })
  const serialized = JSON.stringify(archive)
  if (new TextEncoder().encode(serialized).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup exceeds the supported size limit')
  }
  return serialized
}

export function parseEncryptedBackup(serialized) {
  if (typeof serialized !== 'string' || !serialized
    || new TextEncoder().encode(serialized).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup file is empty or exceeds the 250 MB limit')
  }
  let archive
  try { archive = JSON.parse(serialized) } catch {
    throw new Error('Backup file is not valid JSON')
  }
  if (!archive || archive.format !== BACKUP_FORMAT || ![1, 2, BACKUP_VERSION].includes(archive.formatVersion)
    || (archive.formatVersion === BACKUP_VERSION
      ? archive.inventory?.recordId !== INVENTORY_ID || archive.inventory.vaultId !== archive.vault?.id
      : 'inventory' in archive)) {
    throw new Error('Unsupported backup format or version')
  }
  assertBackupDescriptor(archive.vault)
  if (!Array.isArray(archive.records) || archive.records.length === 0
    || archive.records.length > MAX_BACKUP_RECORDS) {
    throw new Error('Backup contains an invalid record collection')
  }
  return archive
}

// The restore callback owns the parsed snapshot. A caller can review counts
// without writing to storage or passing a different file at confirmation time.
export async function verifyEncryptedBackup(serialized, session) {
  const archive = parseEncryptedBackup(serialized)
  const dataKey = assertUnlockedSession(session)
  if (archive.vault.id !== session.vaultId) {
    throw new Error('Unlock the vault contained in this backup before restoring it')
  }
  const counts = await validateBackupRecords(archive.records, session)
  if (archive.inventory) {
    const expected = await decryptJson(archive.inventory, dataKey)
    if (JSON.stringify(expected) !== JSON.stringify(backupInventory(archive))) {
      throw new Error('Backup inventory does not match the archive')
    }
  }
  return {
    summary: { ...counts, hasInventory: Boolean(archive.inventory) },
    restore: (destination, newPassword) => commitBackup(archive, session, destination, newPassword),
  }
}

export async function restoreEncryptedBackup(serialized, session, destination) {
  const verified = await verifyEncryptedBackup(serialized, session)
  return verified.restore(destination)
}

async function commitBackup(archive, session, destination, newPassword) {
  const dataKey = assertUnlockedSession(session)
  const vault = { ...archive.vault }
  if (newPassword !== undefined) {
    if (newPassword.trim().length < 12) throw new Error('Choose a longer password')
    vault.passwordEnvelope = await wrapDataEncryptionKeyWithPassword(dataKey, newPassword, {
      vaultId: vault.id,
    })
  }
  const database = await openDatabase()
  try {
    const read = database.transaction(STORES.encryptedRecords, 'readonly')
    const existing = await requestResult(read.objectStore(STORES.encryptedRecords).getAll())
    await checkStorageGrowth(existing, archive.records)
    const transaction = database.transaction([STORES.vaults, STORES.encryptedRecords], 'readwrite')
    await requireActiveVault(transaction, destination)
    await commitVault(transaction, session, vault, archive.records)
  } finally {
    database.close()
  }
  return vault
}
