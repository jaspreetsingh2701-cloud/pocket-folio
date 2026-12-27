import { disableDeviceUnlock, hasDeviceUnlock } from './deviceUnlock'
import { unlockVault, type VaultSession } from '../../security/vaultLifecycle'
import { eraseVault, loadVaultDescriptor } from './mobileDatabase'
const channelName = 'pocket-folio-reset'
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
  const channel = new BroadcastChannel(channelName)
  channel.onmessage = () => {
    clearPreferences()
    window.location.reload()
  }
  return () => channel.close()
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
  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel(channelName)
    channel.postMessage('reset')
    channel.close()
  }
  window.location.reload()
}
