import { useConfirmation } from './useConfirmation'
import { invalidateReplacedSessions } from './resetVault'
import { revokeRestoredDeviceAccess } from './deviceUnlock'
import { PasswordInput } from './PasswordInput'
import { storageIssue } from './storagePolicy'
import type { Wallet } from './mobileData'
import { readLastBackup, readBackupSize, recordBackup, updatedCardsSince } from './backupReminder'
import { useState, type ChangeEvent } from 'react'
import {
  unlockVault,
  unlockVaultWithRecoveryKey,
  type VaultDescriptor,
  type VaultSession,
} from '../../security/vaultLifecycle'
import { BackupActions } from './BackupActions'
import { FileUp, ChevronRight } from 'lucide-react'
import { parseEncryptedBackup, restoreEncryptedBackup } from './mobileDatabase'

interface Props {
  cards: Wallet[]
  session: VaultSession
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

type UnlockMethod = 'password' | 'recovery'

export function MobileBackup({ cards, session, onRestored }: Props) {
  const ask = useConfirmation()
  const [lastBackup, setLastBackup] = useState(() => readLastBackup(session.vaultId))
  const [backupSize, setBackupSize] = useState(() => readBackupSize(session.vaultId))
  const changes = lastBackup ? updatedCardsSince(cards, lastBackup) : 0
  function recordExport(file: File) {
    const bytes = file.size
    const date = new Date(file.lastModified).toISOString()
    setLastBackup(date)
    setBackupSize(bytes)
    recordBackup(session.vaultId, date, bytes)
  }
  const [serialized, setSerialized] = useState('')
  const [backupVault, setBackupVault] = useState<VaultDescriptor | null>(null)
  const [backupFileInfo, setBackupFileInfo] = useState<{
    name: string
    size: number
    lastModified: number
  } | null>(null)
  const [backupArchiveInfo, setBackupArchiveInfo] = useState<{
    version: number
    createdAt: string
    recordCount: number
  } | null>(null)
  const [unlockMethod, setUnlockMethod] = useState<UnlockMethod>('password')
  const [password, setPassword] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const selectBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setError('')
    setMessage('')
    setPassword('')
    setRecoveryKey('')
    setUnlockMethod('password')
    setSerialized('')
    setBackupVault(null)
    setBackupFileInfo(null)
    setBackupArchiveInfo(null)
    if (!file) return
    if (file.size > 250 * 1024 * 1024) {
      setError('Backup files must be 250 MB or smaller.')
      return
    }
    try {
      const contents = await file.text()
      const parsed = parseEncryptedBackup(contents)
      setSerialized(contents)
      setBackupVault(parsed.vault)
      setBackupFileInfo({
        name: file.name,
        size: file.size,
        lastModified: file.lastModified,
      })
      setBackupArchiveInfo({
        version: parsed.formatVersion,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : 'Unknown',
        recordCount: parsed.records.length,
      })
    } catch {
      setError('This file is not a supported Pocket Vault backup.')
    }
  }

  const restoreBackup = async () => {
    if (!backupVault || !serialized) return
    if (unlockMethod === 'password' ? !password : !recoveryKey.trim()) return
    setBusy(true)
    setError('')
    setMessage('')
    let importedSession: VaultSession | undefined
    let restoreCommitted = false
    try {
      importedSession =
        unlockMethod === 'password'
          ? await unlockVault(backupVault, password)
          : await unlockVaultWithRecoveryKey(backupVault, recoveryKey.trim())
      if (
        !(await ask({
          title: 'Replace this vault?',
          message:
            'The backup will replace all current data on this device. You’ll need to set up device unlock again. This cannot be undone.',
          action: 'Replace vault',
          destructive: true,
        }))
      ) {
        importedSession.lock()
        importedSession = undefined
        return
      }
      const restoredVault = await restoreEncryptedBackup(
        serialized,
        importedSession,
        session.vaultId,
      )
      restoreCommitted = true
      invalidateReplacedSessions()
      // Failed imports must leave the current vault's device unlock untouched.
      const accessReset = await Promise.allSettled(
        Array.from(new Set([session.vaultId, restoredVault.id]), revokeRestoredDeviceAccess),
      )
      await onRestored(restoredVault, importedSession)
      setSerialized('')
      setBackupVault(null)
      setBackupFileInfo(null)
      setBackupArchiveInfo(null)
      setPassword('')
      setRecoveryKey('')
      if (accessReset.some((result) => result.status === 'rejected' || !result.value)) {
        setError('Backup imported. Check Device unlock in Security because key cleanup failed.')
      } else {
        setMessage('Encrypted backup imported successfully.')
      }
    } catch (error) {
      importedSession?.lock()
      const issue = storageIssue(error)
      if (issue && !restoreCommitted) {
        setError(
          issue + '. The backup was not imported. Free space in Settings → Storage and try again.',
        )
        return
      }
      setError(
        restoreCommitted
          ? 'The backup was restored, but the screen could not refresh. Reopen the app to load it.'
          : 'Could not unlock or restore this backup. Your current vault was not replaced.',
      )
    } finally {
      setBusy(false)
    }
  }

  const hasCredential =
    unlockMethod === 'password' ? Boolean(password) : Boolean(recoveryKey.trim())

  return (
    <section className="mobile-backup" aria-labelledby="backup-heading">
      <h2 id="backup-heading">Backup & restore</h2>
      <BackupActions session={session} disabled={busy} onComplete={recordExport} />
      {lastBackup && (
        <p className="muted">
          Last backup · {new Date(lastBackup).toLocaleString()}
          {backupSize !== null && ' · ' + Math.ceil(backupSize / 1024).toLocaleString() + ' KB'}
          {changes > 0 && (
            <span className="tw:block">
              {changes} {changes === 1 ? 'card' : 'cards'} updated since then
            </span>
          )}
        </p>
      )}
      <div className="wallet-panel">
        <label className="data-row tw:relative">
          <FileUp size={20} />
          Restore from backup <ChevronRight className="tw:ml-auto" size={18} />
          <input
            className="tw:absolute tw:inset-0 tw:w-full tw:opacity-0"
            type="file"
            accept=".pfolio,.json,application/json,application/octet-stream"
            onChange={selectBackup}
            disabled={busy}
          />
        </label>
      </div>
      {backupVault && (
        <div className="mobile-backup-restore">
          <p>Encrypted backup selected. Enter the credential used when this backup was created.</p>
          {backupFileInfo && (
            <p className="backup-file-metadata">
              <strong>{backupFileInfo.name}</strong>
              <br />
              {(backupFileInfo.size / (1024 * 1024)).toFixed(2)} MB · Modified{' '}
              {new Date(backupFileInfo.lastModified).toLocaleString()}
            </p>
          )}
          {backupArchiveInfo && (
            <p className="backup-file-metadata">
              Backup version {backupArchiveInfo.version} · Created{' '}
              {backupArchiveInfo.createdAt === 'Unknown'
                ? 'date unavailable'
                : new Date(backupArchiveInfo.createdAt).toLocaleString()}{' '}
              · {backupArchiveInfo.recordCount} encrypted records
            </p>
          )}
          <div className="mobile-backup-methods" role="group" aria-label="Backup unlock method">
            <button
              type="button"
              aria-pressed={unlockMethod === 'password'}
              onClick={() => {
                setUnlockMethod('password')
                setError('')
              }}
            >
              Master password
            </button>
            <button
              type="button"
              aria-pressed={unlockMethod === 'recovery'}
              onClick={() => {
                setUnlockMethod('recovery')
                setError('')
              }}
            >
              Recovery key
            </button>
          </div>
          {unlockMethod === 'password' ? (
            <>
              <label htmlFor="backup-password">Backup password</label>
              <PasswordInput
                key="backup-password"
                id="backup-password"
                secretName="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </>
          ) : (
            <>
              <label htmlFor="backup-recovery-key">Backup recovery key</label>
              <PasswordInput
                key="backup-recovery-key"
                id="backup-recovery-key"
                secretName="recovery key"
                autoComplete="off"
                value={recoveryKey}
                onChange={(event) => setRecoveryKey(event.target.value)}
              />
            </>
          )}
          <button onClick={restoreBackup} disabled={busy || !hasCredential}>
            {busy ? 'Restoring…' : 'Unlock and restore backup'}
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
    </section>
  )
}
