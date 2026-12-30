import { useLanguage } from '../i18n/language'
import { LanguageButton } from '../i18n/LanguageButton'
import { isAndroidApp } from './androidBiometrics'
import { PasswordInput } from './PasswordInput'
import { BackupRecovery } from './BackupRecovery'
import { useBackAction } from './useBackAction'
import { finishLaunch } from '../../launch'
import { WalletLogo } from '../WalletLogo'
import { SupportLinks } from '../../support/SupportLinks'
import { clearTabSessions } from './sessionTimeout'
import {
  disableDeviceUnlock,
  hasDeviceUnlock,
  unlockWithDevice,
  deviceUnlockError,
} from './deviceUnlock'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Copy, Fingerprint, ShieldCheck } from 'lucide-react'
import {
  createVaultSetup,
  confirmVaultRecoveryKey,
  unlockVault,
  recoverVaultWithNewPassword,
  type PendingVaultSetup,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle'
import { loadVaultDescriptor } from './mobileDatabase'

interface Props {
  copyRecoveryKey: (key: string) => Promise<void>
  onUnlocked: (
    vault: VaultDescriptor,
    session: VaultSession,
    isNewVault: boolean,
    previousDescriptor?: VaultDescriptor,
  ) => Promise<boolean>
}

type Stage =
  'loading' | 'unavailable' | 'create' | 'confirm-recovery' | 'unlock' | 'recover' | 'backup'

export function VaultAccess({ onUnlocked, copyRecoveryKey }: Props) {
  const { t } = useLanguage()
  const [stage, setStage] = useState<Stage>('loading')
  const [slowOpen, setSlowOpen] = useState(false)
  const [vault, setVault] = useState<VaultDescriptor | null>(null)
  const [setup, setSetup] = useState<PendingVaultSetup | null>(null)
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [recoveryCopied, setRecoveryCopied] = useState(false)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setSlowOpen(true)
      finishLaunch()
    }, 12000)
    clearTabSessions()
    loadVaultDescriptor()
      .then((saved) => {
        if (!active) return
        setVault(saved)
        setStage(saved ? 'unlock' : 'create')
      })
      .catch(() => {
        if (active) setStage('unavailable')
      })
      .finally(() => {
        window.clearTimeout(timer)
        if (active) finishLaunch()
      })
    return () => {
      window.clearTimeout(timer)
      active = false
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (stage === 'create') {
        const pending = await createVaultSetup(password)
        setSetup(pending)
        setStage('confirm-recovery')
      } else if (stage === 'confirm-recovery' && setup) {
        const result = await confirmVaultRecoveryKey(setup, recoveryKey.trim())
        if (!(await onUnlocked(result.vault, result.session, true))) setStage('unavailable')
      } else if (stage === 'unlock' && vault) {
        const session = await unlockVault(vault, password)
        await onUnlocked(vault, session, false)
      } else if (stage === 'recover' && vault) {
        const result = await recoverVaultWithNewPassword(vault, recoveryKey.trim(), newPassword)
        const recovered = await onUnlocked(result.vault, result.session, false, vault)
        if (recovered && hasDeviceUnlock(vault.id)) await disableDeviceUnlock(vault.id)
      }
    } catch {
      setError(
        stage === 'unlock'
          ? 'Incorrect password or unsupported vault data.'
          : stage === 'recover'
            ? 'Recovery key is invalid, or the new password could not be set.'
            : 'Could not complete vault setup. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  function backToUnlock() {
    setError('')
    setRecoveryKey('')
    setNewPassword('')
    setStage('unlock')
  }
  const backToSetup = () => {
    if (!busy) setStage('create')
  }
  useBackAction(stage === 'backup' ? backToSetup : stage === 'recover' ? backToUnlock : undefined)
  const deviceUnlockEnabled = stage === 'unlock' && vault && hasDeviceUnlock(vault.id)
  const heading =
    stage === 'create'
      ? 'Create your vault'
      : stage === 'confirm-recovery'
        ? 'Save your recovery key'
        : stage === 'recover'
          ? 'Recover your vault'
          : 'Welcome back'

  if (stage === 'unavailable' || (stage === 'loading' && slowOpen))
    return (
      <main className="vault-access">
        <section className="vault-access-panel" role="alert">
          <h1>
            {slowOpen && stage === 'loading'
              ? t('Still opening your vault')
              : t('Couldn’t open local storage')}
          </h1>
          <p className="vault-access-description">
            {t(
              'Close other Pocket Vault windows and try again. Keep this site’s data so your vault stays on this device.',
            )}{' '}
          </p>
          <button className="primary-action" onClick={() => window.location.reload()}>
            {t('Try again')}
          </button>
          <SupportLinks entry />
        </section>
      </main>
    )

  if (stage === 'loading') return null

  if (stage === 'backup')
    return (
      <main className="vault-access">
        <section className="vault-access-panel mobile-backup">
          <h1>{t('Recover your vault')}</h1>
          <BackupRecovery
            busy={busy}
            setBusy={setBusy}
            onRestored={async (descriptor, session) => {
              if (!(await onUnlocked(descriptor, session, false))) setStage('unavailable')
            }}
          />
          <button className="vault-text-button" disabled={busy} onClick={backToSetup}>
            {t('Back to setup')}
          </button>
        </section>
      </main>
    )

  return (
    <main className="vault-access" data-stage={stage}>
      <section className="vault-access-panel">
        <div className="tw:flex tw:justify-end">
          <LanguageButton />
        </div>
        <WalletLogo className="vault-emblem" />
        <h1>{t(heading)}</h1>
        {stage === 'recover' && (
          <button
            type="button"
            className="vault-text-button vault-back-button"
            onClick={backToUnlock}
          >
            <ArrowLeft size={15} /> {t('Back to unlock')}
          </button>
        )}
        {stage === 'confirm-recovery' && setup ? (
          <>
            <p className="vault-access-description">
              {t(
                'This key is the only way to recover your vault if you forget your password. Store it somewhere safe, separate from this device.',
              )}{' '}
            </p>
            <code className="vault-recovery-key">{setup.recoveryKey}</code>
            <button
              type="button"
              className="vault-copy-recovery"
              onClick={async () => {
                try {
                  await copyRecoveryKey(setup.recoveryKey)
                  setError('')
                  setRecoveryCopied(true)
                  window.setTimeout(() => setRecoveryCopied(false), 1800)
                } catch {
                  setError(
                    'Clipboard access is unavailable. Please select and copy the recovery key manually.',
                  )
                }
              }}
            >
              {recoveryCopied ? <Check size={15} /> : <Copy size={15} />}
              {recoveryCopied ? t('Copied') : t('Copy recovery key')}
            </button>
            <p className="tw:mb-5 tw:text-sm tw:text-(--secondary)">
              {t(
                'Other apps may see copied keys. Keep this app open for 30 seconds for cleanup. Clipboard history may keep a copy.',
              )}{' '}
            </p>
            <form onSubmit={submit}>
              <label htmlFor="recovery-confirm">{t('Enter the recovery key to confirm')}</label>
              <PasswordInput
                secretName="recovery key"
                id="recovery-confirm"
                autoComplete="off"
                value={recoveryKey}
                onChange={(event) => setRecoveryKey(event.target.value)}
                required
              />
              <button disabled={busy || !recoveryKey.trim()}>
                {busy ? t('Confirming…') : t('Confirm and open vault')}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="vault-access-description">
              {stage === 'create'
                ? t(
                    'Choose a strong master password. Your vault data will be encrypted before it is saved on this device.',
                  )
                : stage === 'recover'
                  ? t('Use your recovery key to restore access and choose a new master password.')
                  : deviceUnlockEnabled
                    ? isAndroidApp
                      ? t('Use biometrics or enter your vault password.')
                      : t('Use your device or enter your vault password.')
                    : t('Enter your password to unlock your vault.')}
            </p>
            {deviceUnlockEnabled && (
              <button
                className="primary-action tw:mb-4"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  setError('')
                  try {
                    const session = await unlockWithDevice(vault)
                    await onUnlocked(vault, session, false)
                  } catch (error) {
                    setError(deviceUnlockError(error))
                    document.getElementById('vault-password')?.focus()
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <Fingerprint size={19} />
                {isAndroidApp ? t('Unlock with biometrics') : t('Unlock with device')}
              </button>
            )}
            <form onSubmit={submit}>
              {stage === 'recover' ? (
                <>
                  <label htmlFor="recovery-key">{t('Recovery key')}</label>
                  <PasswordInput
                    secretName="recovery key"
                    id="recovery-key"
                    autoComplete="off"
                    value={recoveryKey}
                    onChange={(event) => setRecoveryKey(event.target.value)}
                    required
                  />
                  <label htmlFor="new-vault-password">{t('New master password')}</label>
                  <PasswordInput
                    key="new"
                    id="new-vault-password"
                    autoComplete="new-password"
                    minLength={12}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                </>
              ) : (
                <>
                  <label htmlFor="vault-password">{t('Master password')}</label>
                  <PasswordInput
                    key="master"
                    id="vault-password"
                    autoComplete={stage === 'create' ? 'new-password' : 'current-password'}
                    minLength={stage === 'create' ? 12 : undefined}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </>
              )}
              <button
                disabled={
                  busy ||
                  (stage === 'recover'
                    ? !recoveryKey.trim() || newPassword.length < 12
                    : !password.trim())
                }
              >
                {busy
                  ? t('Please wait…')
                  : stage === 'create'
                    ? t('Create encrypted vault')
                    : stage === 'recover'
                      ? t('Recover and unlock')
                      : t('Unlock vault')}
              </button>
            </form>
            {stage === 'create' && (
              <button
                className="vault-text-button"
                disabled={busy}
                onClick={() => {
                  setPassword('')
                  setError('')
                  setStage('backup')
                }}
              >
                {t('Restore a backup')}
              </button>
            )}
            {stage === 'unlock' && (
              <button
                className="vault-text-button"
                disabled={busy}
                onClick={() => {
                  setError('')
                  setStage('recover')
                }}
              >
                {t('Forgot your password?')}
              </button>
            )}
          </>
        )}
        {error && (
          <p className="vault-access-error" role="alert">
            {t(error)}
          </p>
        )}
        {stage === 'unlock' ? (
          <p className="vault-access-footnote">
            <ShieldCheck size={18} /> {t('Encrypted on this device')}
          </p>
        ) : (
          <p className="vault-access-footnote">
            {t(
              'No account or cloud sync. If both your password and recovery key are lost, this vault cannot be recovered.',
            )}{' '}
          </p>
        )}
        <SupportLinks entry />
      </section>
    </main>
  )
}
