import { isAndroidApp } from './androidBiometrics'
import { PasswordInput } from './PasswordInput'
import { BackupRecovery } from './BackupRecovery'
import { useBackAction } from './useBackAction'
import { finishLaunch } from '../../launch'
import { WalletLogo } from '../WalletLogo'
import { SupportLinks } from '../../support/SupportLinks'
import { isInstalledWebApp, resumeActivityTime } from './sessionTimeout'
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
  restoreVaultSession,
  type PendingVaultSetup,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle'
import { loadVaultDescriptor } from './mobileDatabase'

interface Props {
  onUnlocked: (
    vault: VaultDescriptor,
    session: VaultSession,
    isNewVault: boolean,
    lastActivity?: number,
    previousDescriptor?: VaultDescriptor,
  ) => Promise<boolean>
}

type Stage =
  'loading' | 'unavailable' | 'create' | 'confirm-recovery' | 'unlock' | 'recover' | 'backup'

export function VaultAccess({ onUnlocked }: Props) {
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
    loadVaultDescriptor()
      .then(async (saved) => {
        if (!active) return
        setVault(saved)
        if (saved && (isAndroidApp || isInstalledWebApp() || window.opener)) {
          // Installed apps and new windows must never inherit a previous tab's key.
          try {
            globalThis.sessionStorage?.removeItem(`pocket-folio-session:${saved.id}`)
          } catch {
            // Continue to the unlock screen even if browser storage is unavailable.
          }
        } else if (saved) {
          // Restore only within this tab's browser session; sessionStorage survives refresh.
          try {
            const serializedKey = globalThis.sessionStorage?.getItem(
              `pocket-folio-session:${saved.id}`,
            )
            const lastActivity = resumeActivityTime(saved.id)
            if (serializedKey && !lastActivity) {
              globalThis.sessionStorage?.removeItem(`pocket-folio-session:${saved.id}`)
            } else if (serializedKey) {
              const session = await restoreVaultSession(saved, serializedKey)
              if (!active) {
                session.lock()
                return
              }
              if (await onUnlocked(saved, session, false, lastActivity)) return finishLaunch()
              globalThis.sessionStorage?.removeItem(`pocket-folio-session:${saved.id}`)
            }
          } catch {
            try {
              globalThis.sessionStorage?.removeItem(`pocket-folio-session:${saved.id}`)
            } catch {
              /* Storage may be unavailable. */
            }
          }
        }
        if (active) setStage(saved ? 'unlock' : 'create')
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
  }, [onUnlocked])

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
        const recovered = await onUnlocked(result.vault, result.session, false, undefined, vault)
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
              ? 'Still opening your vault'
              : 'Couldn’t open local storage'}
          </h1>
          <p className="vault-access-description">
            Close other Pocket Vault windows and try again. Keep this site’s data so your vault
            stays on this device.
          </p>
          <button className="primary-action" onClick={() => window.location.reload()}>
            Try again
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
          <h1>Recover your vault</h1>
          <BackupRecovery
            busy={busy}
            setBusy={setBusy}
            onRestored={async (descriptor, session) => {
              if (!(await onUnlocked(descriptor, session, false))) setStage('unavailable')
            }}
          />
          <button className="vault-text-button" disabled={busy} onClick={backToSetup}>
            Back to setup
          </button>
        </section>
      </main>
    )

  return (
    <main className="vault-access" data-stage={stage}>
      <section className="vault-access-panel">
        <WalletLogo className="vault-emblem" />
        <h1>{heading}</h1>
        {stage === 'recover' && (
          <button
            type="button"
            className="vault-text-button vault-back-button"
            onClick={backToUnlock}
          >
            <ArrowLeft size={15} /> Back to unlock
          </button>
        )}
        {stage === 'confirm-recovery' && setup ? (
          <>
            <p className="vault-access-description">
              This key is the only way to recover your vault if you forget your password. Store it
              somewhere safe, separate from this device.
            </p>
            <code className="vault-recovery-key">{setup.recoveryKey}</code>
            <button
              type="button"
              className="vault-copy-recovery"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(setup.recoveryKey)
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
              {recoveryCopied ? 'Copied' : 'Copy recovery key'}
            </button>
            <form onSubmit={submit}>
              <label htmlFor="recovery-confirm">Enter the recovery key to confirm</label>
              <PasswordInput
                secretName="recovery key"
                id="recovery-confirm"
                autoComplete="off"
                value={recoveryKey}
                onChange={(event) => setRecoveryKey(event.target.value)}
                required
              />
              <button disabled={busy || !recoveryKey.trim()}>
                {busy ? 'Confirming…' : 'Confirm and open vault'}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="vault-access-description">
              {stage === 'create'
                ? 'Choose a strong master password. Your vault data will be encrypted before it is saved on this device.'
                : stage === 'recover'
                  ? 'Use your recovery key to restore access and choose a new master password.'
                  : deviceUnlockEnabled
                    ? isAndroidApp
                      ? 'Use biometrics or enter your vault password.'
                      : 'Use your device or enter your vault password.'
                    : 'Enter your password to unlock your vault.'}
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
                {isAndroidApp ? 'Unlock with biometrics' : 'Unlock with device'}
              </button>
            )}
            <form onSubmit={submit}>
              {stage === 'recover' ? (
                <>
                  <label htmlFor="recovery-key">Recovery key</label>
                  <PasswordInput
                    secretName="recovery key"
                    id="recovery-key"
                    autoComplete="off"
                    value={recoveryKey}
                    onChange={(event) => setRecoveryKey(event.target.value)}
                    required
                  />
                  <label htmlFor="new-vault-password">New master password</label>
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
                  <label htmlFor="vault-password">Master password</label>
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
                  ? 'Please wait…'
                  : stage === 'create'
                    ? 'Create encrypted vault'
                    : stage === 'recover'
                      ? 'Recover and unlock'
                      : 'Unlock vault'}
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
                Restore a backup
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
                Forgot your password?
              </button>
            )}
          </>
        )}
        {error && (
          <p className="vault-access-error" role="alert">
            {error}
          </p>
        )}
        {stage === 'unlock' ? (
          <p className="vault-access-footnote">
            <ShieldCheck size={18} /> Encrypted on this device
          </p>
        ) : (
          <p className="vault-access-footnote">
            No account or cloud sync. If both your password and recovery key are lost, this vault
            cannot be recovered.
          </p>
        )}
        <SupportLinks entry />
      </section>
    </main>
  )
}
