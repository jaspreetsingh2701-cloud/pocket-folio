const CARD_STORAGE_KEY = 'pocket-folio-cards-v2'
const FORM_STORAGE_KEY = 'pocket-folio-forms-v1'
const PROFILE_NAME_KEY = 'pocket-folio-profile-name-v1'

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWalletField(value) {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.label === 'string'
    && typeof value.value === 'string'
    && (value.sensitive === undefined || typeof value.sensitive === 'boolean')
}

function isWallet(value) {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.owner === 'string'
    && typeof value.tone === 'string'
    && Array.isArray(value.fields)
    && value.fields.every(isWalletField)
    && (value.employmentHistory === undefined || Array.isArray(value.employmentHistory))
}

function isFormTemplate(value) {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && Array.isArray(value.fieldIds)
    && value.fieldIds.every((id) => typeof id === 'string')
    && Array.isArray(value.customFields)
    && value.customFields.every(isWalletField)
}

function loadCollection(storage, key, isValid, fallback) {
  try {
    const saved = storage?.getItem(key)
    if (saved === null || saved === undefined) return fallback
    const parsed = JSON.parse(saved)
    return Array.isArray(parsed) && parsed.every(isValid) ? parsed : fallback
  } catch {
    return fallback
  }
}

function saveCollection(storage, key, value, isValid) {
  if (!Array.isArray(value) || !value.every(isValid)) return false
  try {
    storage?.setItem(key, JSON.stringify(value))
    return Boolean(storage)
  } catch {
    return false
  }
}

export function loadWallets(storage, fallback) {
  return loadCollection(storage, CARD_STORAGE_KEY, isWallet, fallback)
}

export function saveWallets(storage, wallets) {
  return saveCollection(storage, CARD_STORAGE_KEY, wallets, isWallet)
}

export function loadForms(storage) {
  return loadCollection(storage, FORM_STORAGE_KEY, isFormTemplate, [])
}

export function saveForms(storage, forms) {
  return saveCollection(storage, FORM_STORAGE_KEY, forms, isFormTemplate)
}

export function loadProfileName(storage) {
  try {
    const name = storage?.getItem(PROFILE_NAME_KEY)
    return typeof name === 'string' ? name.trim().slice(0, 40) : ''
  } catch {
    return ''
  }
}

export function saveProfileName(storage, name) {
  const cleanedName = typeof name === 'string' ? name.trim().replace(/\\s+/g, ' ').slice(0, 40) : ''
  if (!cleanedName) return false
  try {
    storage?.setItem(PROFILE_NAME_KEY, cleanedName)
    return Boolean(storage)
  } catch {
    return false
  }
}
