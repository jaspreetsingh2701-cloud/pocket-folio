import { Fingerprint } from 'lucide-react'
import { disableDeviceUnlock, hasDeviceUnlock, unlockWithDevice } from './deviceUnlock'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Copy, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react'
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
  ) => Promise<boolean>
}

type Stage = 'loading' | 'unavailable' | 'create' | 'confirm-recovery' | 'unlock' | 'recover'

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
  const [showPassword, setShowPassword] = useState(false)
  const [recoveryCopied, setRecoveryCopied] = useState(false)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => setSlowOpen(true), 12000)
    loadVaultDescriptor()
      .then(async (saved) => {
        if (!active) return
        setVault(saved)
        if (saved) {
          // Restore only within this tab's browser session; sessionStorage survives refresh.
          try {
            const serializedKey = globalThis.sessionStorage?.getItem(
              `pocket-folio-session:${saved.id}`,
            )
            if (serializedKey) {
              const session = await restoreVaultSession(saved, serializedKey)
              if (!active) {
                session.lock()
                return
              }
              if (await onUnlocked(saved, session, false)) return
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
      .finally(() => window.clearTimeout(timer))
    return () => {
      window.clearTimeout(timer)
      active = false
    }
  }, [onUnlocked])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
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
        if (hasDeviceUnlock(vault.id)) disableDeviceUnlock(vault.id)
        await onUnlocked(result.vault, result.session, false)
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
            Close other Pocket Folio windows and try again. Keep this site’s data so your vault
            stays on this device.
          </p>
          <button className="primary-action" onClick={() => window.location.reload()}>
            Try again
          </button>
        </section>
      </main>
    )

  if (stage === 'loading')
    return (
      <main className="launch-status">
        <img className="launch-logo" src="/pocket-folio-icon.svg" alt="" />
        <strong>Pocket Folio</strong>
        <small role="status">Opening your vault…</small>
      </main>
    )

  return (
    <main className="vault-access" data-stage={stage}>
      <section className="vault-access-panel">
        <div className="vault-emblem" aria-hidden="true">
          <LockKeyhole size={40} />
        </div>
        <h1>{heading}</h1>
        {stage === 'recover' && (
          <button
            type="button"
            className="vault-text-button vault-back-button"
            onClick={() => {
              setError('')
              setRecoveryKey('')
              setNewPassword('')
              setStage('unlock')
            }}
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
              <input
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
                  : 'Enter your password to unlock your vault.'}
            </p>
            {stage === 'unlock' && vault && hasDeviceUnlock(vault.id) && (
              <button
                className="primary-action tw:mb-4"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  try {
                    const session = await unlockWithDevice(vault)
                    await onUnlocked(vault, session, false)
                  } catch {
                    setError('Device unlock unavailable. Use your password instead.')
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <Fingerprint size={19} />
                Unlock with device
              </button>
            )}
            <form onSubmit={submit}>
              {stage === 'recover' ? (
                <>
                  <label htmlFor="recovery-key">Recovery key</label>
                  <input
                    id="recovery-key"
                    autoComplete="off"
                    value={recoveryKey}
                    onChange={(event) => setRecoveryKey(event.target.value)}
                    required
                  />
                  <label htmlFor="new-vault-password">New master password</label>
                  <div className="vault-password-control">
                    <input
                      id="new-vault-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={12}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="vault-password-toggle"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <label htmlFor="vault-password">Master password</label>
                  <div className="vault-password-control">
                    <input
                      id="vault-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={stage === 'create' ? 'new-password' : 'current-password'}
                      minLength={stage === 'create' ? 12 : undefined}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="vault-password-toggle"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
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
            {stage === 'unlock' && (
              <button
                className="vault-text-button"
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
      </section>
    </main>
  )
}
