import { useLanguage } from '../i18n/language'
import { useEffect, useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { isAndroidApp } from './androidBiometrics'
import { PasswordInput } from './PasswordInput'
import {
  disableDeviceUnlock,
  enableDeviceUnlock,
  hasDeviceUnlock,
  deviceUnlockError,
  deviceUnlockAvailability,
} from './deviceUnlock'
import { loadVaultDescriptor } from './mobileDatabase'
import { unlockVault, type VaultSession } from '../../security/vaultLifecycle'
import { WalletSheet } from './WalletSheet'

export function DeviceUnlockSettings({ session }: { session: VaultSession }) {
  const { t } = useLanguage()
  const [enabled, setEnabled] = useState(() => hasDeviceUnlock(session.vaultId))
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState<string>()

  useEffect(() => {
    let active = true
    void deviceUnlockAvailability().then((message) => {
      if (active) setAvailability(message)
    })
    return () => {
      active = false
    }
  }, [])

  async function disable() {
    setBusy(true)
    setError('')
    try {
      await disableDeviceUnlock(session.vaultId)
      setEnabled(false)
    } catch (error) {
      setError(deviceUnlockError(error))
    } finally {
      setBusy(false)
    }
  }

  async function enable(password: string) {
    setBusy(true)
    setError('')
    try {
      const vault = await loadVaultDescriptor()
      if (!vault || vault.id !== session.vaultId)
        return setError('Your vault changed. Reopen it and try again.')
      const verified = await unlockVault(vault, password).catch(() => null)
      if (!verified)
        return setError('Could not verify your vault password. Check it and try again.')
      verified.lock()
      if (!session.isUnlocked) return
      await enableDeviceUnlock(session)
      setEnabled(true)
      setOpen(false)
    } catch (error) {
      setError(deviceUnlockError(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div>
        <label className="data-row">
          <Fingerprint size={18} />
          {t('Device unlock')}{' '}
          <input
            type="checkbox"
            role="switch"
            className="tw:ml-auto"
            checked={enabled}
            disabled={busy || (!enabled && availability !== '')}
            onChange={() => {
              if (enabled) {
                void disable()
              } else {
                setError('')
                setOpen(true)
              }
            }}
          />
        </label>
        <p className="muted tw:pb-3 tw:text-sm">
          {availability === undefined
            ? t('Checking device support…')
            : availability ||
              (isAndroidApp
                ? 'Any eligible fingerprint or face enrolled on this phone can open your vault. Your vault password still works.'
                : 'Use a fingerprint, face or device PIN with a compatible passkey. Your vault password still works.')}
        </p>
      </div>
      {!open && error && <p role="alert">{error}</p>}
      {open && (
        <WalletSheet
          title={t('Device unlock')}
          onClose={() => {
            if (!busy) setOpen(false)
          }}
        >
          <p>
            {isAndroidApp
              ? t(
                  'Confirm your vault password, then use your fingerprint or face when Android asks.',
                )
              : t(
                  'Confirm your vault password and approve the passkey prompts. You may be asked to verify twice.',
                )}
          </p>
          <form
            className="tw:mt-4 tw:grid tw:gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              const password = String(new FormData(e.currentTarget).get('password'))
              e.currentTarget.reset()
              void enable(password)
            }}
          >
            <div className="form-label">
              <PasswordInput
                label={t('Vault password')}
                name="password"
                required
                autoComplete="current-password"
                disabled={busy}
              />
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary-action" disabled={busy}>
              {busy ? t('Verifying…') : t('Set up device unlock')}
            </button>
          </form>
        </WalletSheet>
      )}
    </>
  )
}
