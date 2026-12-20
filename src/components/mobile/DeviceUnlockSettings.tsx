import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { disableDeviceUnlock, enableDeviceUnlock, hasDeviceUnlock } from './deviceUnlock'
import { loadVaultDescriptor } from './mobileDatabase'
import { unlockVault, type VaultSession } from '../../security/vaultLifecycle'
import { WalletSheet } from './WalletSheet'

export function DeviceUnlockSettings({ session }: { session: VaultSession }) {
  const [enabled, setEnabled] = useState(() => hasDeviceUnlock(session.vaultId))
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function enable(password: string) {
    setBusy(true)
    setError('')
    try {
      const vault = await loadVaultDescriptor()
      if (!vault || vault.id !== session.vaultId) return
      const verified = await unlockVault(vault, password)
      verified.lock()
      if (!session.isUnlocked) return
      await enableDeviceUnlock(session)
      setEnabled(true)
      setOpen(false)
    } catch {
      setError(
        'Could not enable device unlock. Check your password and use a device that supports passkeys with PRF.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <label className="data-row">
        <Fingerprint size={18} />
        Device unlock
        <input
          type="checkbox"
          role="switch"
          className="tw:ml-auto"
          checked={enabled}
          disabled={!window.PublicKeyCredential || busy}
          onChange={() => {
            if (enabled) {
              disableDeviceUnlock(session.vaultId)
              setEnabled(false)
            } else setOpen(true)
          }}
        />
      </label>
      {open && (
        <WalletSheet
          title="Device unlock"
          onClose={() => {
            if (!busy) setOpen(false)
          }}
        >
          <p>
            Confirm your vault password, then use your device’s fingerprint, face or PIN to set up a
            passkey. You can still unlock with your password.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const password = String(new FormData(e.currentTarget).get('password'))
              e.currentTarget.reset()
              void enable(password)
            }}
          >
            <label>
              Vault password
              <input type="password" name="password" required autoComplete="current-password" />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary-action tw:mt-4" disabled={busy}>
              Set up device unlock
            </button>
          </form>
        </WalletSheet>
      )}
    </>
  )
}
