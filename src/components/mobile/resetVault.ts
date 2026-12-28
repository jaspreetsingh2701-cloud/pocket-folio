import { disableDeviceUnlock, hasDeviceUnlock } from './deviceUnlock'
import { unlockVault, type VaultSession } from '../../security/vaultLifecycle'
import { eraseVault, loadEncryptedAppData, loadVaultDescriptor } from './mobileDatabase'

const channelName = 'pocket-folio-reset'
let channel: BroadcastChannel | undefined

function clearTabSessions() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('pocket-folio-session:') || key.startsWith('pocket-folio-activity:'))
        sessionStorage.removeItem(key)
    }
  } catch {
    // An unavailable session store must not block a committed restore.
  }
}

// Use the listening channel so the tab performing the restore does not reload itself.
export function invalidateReplacedSessions() {
  clearTabSessions()
  channel?.postMessage('restored')
}

// Once replacement commits, the old vault may no longer be used, even if the
// new records cannot be displayed or the screen locked during the import.
export async function loadRestoredData(
  previous: VaultSession | null,
  incoming: VaultSession,
  isLocking: () => boolean,
) {
  try {
    const data = await loadEncryptedAppData(incoming)
    if (previous?.isUnlocked && !isLocking()) return data
    incoming.lock()
    window.location.reload()
  } catch (error) {
    incoming.lock()
    window.location.reload()
    throw error
  } finally {
    previous?.lock()
  }
}

function clearPreferences() {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      const storage = window[name]
      for (const key of Object.keys(storage)) {
        if (key.startsWith('pocket-folio-')) storage.removeItem(key)
      }
    } catch {
      // Storage access may be disabled independently of IndexedDB.
    }
  }
}
export function subscribeToReset() {
  if (!('BroadcastChannel' in window)) return
  const listener = new BroadcastChannel(channelName)
  channel = listener
  listener.onmessage = ({ data }) => {
    if (data === 'restored') clearTabSessions()
    else if (data === 'reset') clearPreferences()
    else return
    window.location.reload()
  }
  return () => {
    listener.close()
    if (channel === listener) channel = undefined
  }
}
export async function resetVault(session: VaultSession, password: string, pending: Promise<void>) {
  const descriptor = await loadVaultDescriptor()
  if (!descriptor || descriptor.id !== session.vaultId)
    throw Error('The active vault changed. Reopen Pocket Vault.')
  const verification = await unlockVault(descriptor, password).catch(() => {
    throw Error('Could not verify the master password.')
  })
  verification.lock()
  // An explicit erase can still proceed if the last save ran out of space.
  await pending.catch(() => undefined)
  if (hasDeviceUnlock(session.vaultId)) await disableDeviceUnlock(session.vaultId)
  await eraseVault(session)
  clearPreferences()
  channel?.postMessage('reset')
  window.location.reload()
}
