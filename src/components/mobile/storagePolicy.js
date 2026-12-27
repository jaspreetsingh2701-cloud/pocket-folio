const key = 'pocket-folio-storage-share'
export const defaultShare = 1 / 3
export function readShare() {
  try {
    const share = Number(globalThis.localStorage?.getItem(key))
    if (share > 0 && share <= 0.5) return share
  } catch {
    // The browser may deny local storage.
  }
  return defaultShare
}
export function storageBounds(usage, quota, share = readShare()) {
  const maximum = Math.floor(quota / 2)
  const minimum = Math.max(1, Math.ceil(usage))
  const limit = Math.max(minimum, Math.min(maximum, Math.floor(share * quota)))
  return { minimum, maximum, limit }
}
export function saveShare(share) {
  if (!(share > 0 && share <= 0.5)) throw new RangeError('Invalid storage limit')
  globalThis.localStorage.setItem(key, String(share))
}
export function storageIssue(error) {
  if (error?.name === 'QuotaExceededError') return 'Device storage full'
  if (error?.name === 'StorageLimitError') return 'Storage limit reached'
  return null
}

// Ciphertext, nonce and record IDs are ASCII strings, including binary attachments.
// Count only the change since the previous save. Browser estimates include the
// existing database, offline files and other storage for this origin.
function recordBytes(records) {
  return records.reduce((total, { ciphertext, ...metadata }) => {
    // Avoid copying large base64 file payloads during every autosave.
    return total + ciphertext.length + JSON.stringify(metadata).length + ',"ciphertext":""'.length
  }, 0)
}
export async function checkStorageGrowth(previous, next) {
  let estimate
  try {
    estimate = await globalThis.navigator?.storage?.estimate?.()
  } catch {
    // IndexedDB still enforces device limits if the estimate API is unavailable.
    return
  }
  if (!estimate?.quota) return
  const growth = recordBytes(next) - recordBytes(previous)
  if (growth <= 0) return
  const { quota, usage = 0 } = estimate
  if (usage + growth > quota) throw new DOMException('Device storage full', 'QuotaExceededError')
  if (usage + growth > storageBounds(usage, quota).limit) {
    const error = new Error('Storage limit reached')
    error.name = 'StorageLimitError'
    throw error
  }
}
