import { useLanguage } from '../i18n/language'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { FileUp, ChevronRight } from 'lucide-react'
import {
  unlockVault,
  unlockVaultWithRecoveryKey,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle'
import { invalidateReplacedSessions } from './resetVault'
import { revokeRestoredDeviceAccess } from './deviceUnlock'
import { PasswordInput } from './PasswordInput'
import { storageIssue } from './storagePolicy'
import type { Confirmation } from './useConfirmation'
import { parseEncryptedBackup, verifyEncryptedBackup, type VerifiedBackup } from './mobileDatabase'

interface Props {
  destination?: { session: VaultSession; ask: (request: Confirmation) => Promise<boolean> }
  busy: boolean
  setBusy: (busy: boolean) => void
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

interface Selection {
  name: string
  serialized: string
  vault: VaultDescriptor
  createdAt: string
  version: number
}

export function BackupRecovery({ destination, busy, setBusy, onRestored }: Props) {
  const { t } = useLanguage()
  const [file, setFile] = useState<Selection>()
  const [recovery, setRecovery] = useState(false)
  const [credential, setCredential] = useState('')
  const [verified, setVerified] = useState<VerifiedBackup>()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const temporary = useRef<VaultSession | null>(null)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      temporary.current?.lock()
    }
  }, [])

  function closePreview() {
    temporary.current?.lock()
    temporary.current = null
    setVerified(undefined)
    setFile(undefined)
    setPassword('')
    setRepeat('')
    setCredential('')
    setRecovery(false)
    setMessage('')
    setError('')
  }

  useEffect(() => {
    if (!verified) return
    const timer = window.setTimeout(() => {
      closePreview()
      setError('Preview expired. Select your backup again.')
    }, 120_000)
    return () => window.clearTimeout(timer)
  }, [verified])

  async function selectBackup(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    closePreview()
    if (selected.size > 250 * 1024 * 1024) {
      setError('Backup files must be 250 MB or smaller.')
      return
    }
    setBusy(true)
    try {
      const serialized = await selected.text()
      const { vault, createdAt, formatVersion } = parseEncryptedBackup(serialized)
      setFile({ name: selected.name, serialized, vault, createdAt, version: formatVersion })
    } catch {
      setError('This file is not a supported Pocket Vault backup.')
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    if (!file) return
    setBusy(true)
    setError('')
    setCredential('')
    try {
      const session = recovery
        ? await unlockVaultWithRecoveryKey(file.vault, credential.trim())
        : await unlockVault(file.vault, credential)
      if (!mounted.current) return session.lock()
      temporary.current = session
      const result = await verifyEncryptedBackup(file.serialized, session)
      // The verified snapshot now owns the archive. Release the original file text.
      setFile({ ...file, serialized: '' })
      setVerified(result)
    } catch {
      temporary.current?.lock()
      temporary.current = null
      setError(
        'Check the backup password or recovery key and use an intact file. Your current vault was not replaced.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    const session = temporary.current
    if (!verified || !session) return
    setBusy(true)
    let committed = false
    try {
      if (
        destination &&
        !(await destination.ask({
          title: 'Replace this vault?',
          message:
            'This replaces every profile on this device. Set up device unlock again after restoring. This cannot be undone.',
          action: 'Replace vault',
          destructive: true,
        }))
      )
        return
      if (session !== temporary.current || !mounted.current) return
      const currentId = destination?.session.vaultId
      const restored = await verified.restore(destination?.session, recovery ? password : undefined)
      committed = true
      temporary.current = null
      invalidateReplacedSessions()
      const ids = new Set([restored.id])
      if (currentId) ids.add(currentId)
      const cleanup = await Promise.allSettled(Array.from(ids, revokeRestoredDeviceAccess))
      await onRestored(restored, session)
      closePreview()
      if (cleanup.some((result) => result.status === 'rejected' || !result.value)) {
        setError('Backup imported. Check Device unlock in Security because key cleanup failed.')
      } else {
        setMessage('Encrypted backup imported successfully.')
      }
    } catch (cause) {
      if (committed) session.lock()
      closePreview()
      const issue = storageIssue(cause)
      setError(
        committed
          ? 'The backup was restored, but the screen could not refresh. Reopen the app to load it.'
          : issue
            ? issue + '. The backup was not imported. Free space and try again.'
            : 'Could not restore this backup. Your current vault was not replaced.',
      )
    } finally {
      if (!committed && temporary.current === session) closePreview()
      setBusy(false)
    }
  }

  const summary = verified?.summary
  return (
    <>
      <div className="wallet-panel">
        <label className="data-row tw:relative tw:min-h-14">
          <FileUp size={20} />
          {t('Restore from backup')} <ChevronRight className="tw:ml-auto" size={18} />
          <input
            className="tw:absolute tw:inset-0 tw:w-full tw:opacity-0"
            type="file"
            accept=".pfolio,.json,application/json,application/octet-stream"
            onChange={selectBackup}
            disabled={busy}
          />
        </label>
      </div>
      {file && (
        <div className="mobile-backup-restore tw:mt-3 tw:grid tw:gap-2 tw:text-left">
          <p className="tw:break-all">
            <strong>{file.name}</strong>
            <br />
            {t('Backup version')} {file.version} ·{' '}
            {file.createdAt ? new Date(file.createdAt).toLocaleString() : t('Date unavailable')}
          </p>
          {!summary ? (
            <>
              <p>
                {t(
                  'Check this file without changing your vault. Use the password or recovery key from when you saved it.',
                )}{' '}
              </p>
              <div
                className="mobile-backup-methods"
                role="group"
                aria-label={t('Backup unlock method')}
              >
                {[false, true].map((useKey) => (
                  <button
                    key={String(useKey)}
                    disabled={busy}
                    aria-pressed={recovery === useKey}
                    onClick={() => {
                      setRecovery(useKey)
                      setCredential('')
                      setError('')
                    }}
                  >
                    {useKey ? t('Recovery key') : t('Master password')}
                  </button>
                ))}
              </div>
              <PasswordInput
                key={String(recovery)}
                label={recovery ? t('Backup recovery key') : t('Backup password')}
                id={recovery ? 'backup-recovery-key' : 'backup-password'}
                autoComplete={recovery ? 'off' : 'current-password'}
                secretName={recovery ? 'recovery key' : 'password'}
                disabled={busy}
                value={credential}
                onChange={(event) => setCredential(event.target.value)}
              />
              <button
                className="primary-action"
                disabled={busy || !credential.trim()}
                onClick={verify}
              >
                {busy ? t('Checking…') : t('Verify backup')}
              </button>
            </>
          ) : (
            <>
              <div role="status">
                <strong>
                  {summary.hasInventory ? t('Backup verified') : t('Older backup checked')}
                </strong>
                {!summary.hasInventory && (
                  <p>
                    {t(
                      'Only the records present could be checked. Missing records may go undetected.',
                    )}{' '}
                  </p>
                )}
                <p>
                  {t('Profiles')} {summary.profiles} {t('· Cards')} {summary.cards} {t('· Files')}{' '}
                  {summary.files} {t('· Forms')} {summary.forms}
                </p>
              </div>
              {recovery && (
                <>
                  <p>
                    {t(
                      'To restore, choose a new password of at least 12 characters. Your original backup stays unchanged.',
                    )}{' '}
                  </p>
                  <PasswordInput
                    label={t('New vault password')}
                    autoComplete="new-password"
                    disabled={busy}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <PasswordInput
                    label={t('Confirm new password')}
                    autoComplete="new-password"
                    disabled={busy}
                    value={repeat}
                    onChange={(event) => setRepeat(event.target.value)}
                  />
                  {repeat && password !== repeat && (
                    <p role="alert">{t('Passwords do not match.')}</p>
                  )}
                </>
              )}
              <button
                className="primary-action"
                disabled={
                  busy || (recovery && (password.trim().length < 12 || password !== repeat))
                }
                onClick={restore}
              >
                {busy ? t('Restoring…') : t('Restore this backup')}
              </button>
            </>
          )}
          <button disabled={busy} onClick={closePreview}>
            {summary ? t('Done') : t('Cancel')}
          </button>
        </div>
      )}
      {message && (
        <p className="mobile-backup-message" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mobile-backup-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
