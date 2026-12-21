import { useConfirmation } from './useConfirmation'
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
import { Download, FileUp, Share2, ChevronRight } from 'lucide-react'
import {
  exportEncryptedBackup,
  parseEncryptedBackup,
  restoreEncryptedBackup,
} from './mobileDatabase'

interface Props {
  cards: Wallet[]
  session: VaultSession
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

type UnlockMethod = 'password' | 'recovery'

function backupFilename() {
  return `pocket-vault-backup-${new Date().toISOString().slice(0, 10)}.pfolio`
}

export function MobileBackup({ cards, session, onRestored }: Props) {
  const ask = useConfirmation()
  const [lastBackup, setLastBackup] = useState(() => readLastBackup(session.vaultId))
  const [backupSize, setBackupSize] = useState(() => readBackupSize(session.vaultId))
  const changes = lastBackup ? updatedCardsSince(cards, lastBackup) : 0
  function recordExport(bytes: number) {
    const date = new Date().toISOString()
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

  const exportBackup = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const contents = await exportEncryptedBackup(session)
      const blob = new Blob([contents], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = backupFilename()
      anchor.click()
      recordExport(blob.size)
      URL.revokeObjectURL(url)
      const sizeMb = blob.size / (1024 * 1024)
      setMessage(
        'Encrypted backup exported (' + sizeMb.toFixed(2) + ' MB). Store it somewhere private.',
      )
    } catch {
      setError('Could not create a backup. Keep the app open and try again.')
    } finally {
      setBusy(false)
    }
  }

  const shareBackup = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const contents = await exportEncryptedBackup(session)
      const filename = backupFilename()
      const file = new File([contents], filename, { type: 'application/octet-stream' })
      const shareApi = navigator as Navigator & {
        share?: (data: ShareData) => Promise<void>
        canShare?: (data: ShareData) => boolean
      }
      if (shareApi.share && shareApi.canShare?.({ files: [file] })) {
        await shareApi.share({
          files: [file],
          title: 'Pocket Vault encrypted backup',
          text: 'Encrypted Pocket Vault backup. Keep your recovery key separate.',
        })
        recordExport(file.size)
        setMessage(
          'Share sheet opened for encrypted backup (' +
            (file.size / (1024 * 1024)).toFixed(2) +
            ' MB). Choose an available app.',
        )
      } else {
        const url = URL.createObjectURL(file)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = filename
        anchor.click()
        recordExport(file.size)
        URL.revokeObjectURL(url)
        setMessage(
          'File sharing is not supported here, so the encrypted backup was downloaded instead.',
        )
      }
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError')
        setMessage('Sharing cancelled. Your vault was not changed.')
      else
        setError(
          'Could not share the backup. Try exporting it and sharing the downloaded file manually.',
        )
    } finally {
      setBusy(false)
    }
  }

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
      setBackupFileInfo({ name: file.name, size: file.size, lastModified: file.lastModified })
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
      if (issue) {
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
      <p>
        {lastBackup
          ? 'Last export · ' + new Date(lastBackup).toLocaleString()
          : 'No exports recorded on this device'}
      </p>
      {lastBackup && (
        <div className="wallet-panel tw:mb-4">
          {backupSize !== null && (
            <div className="data-row tw:justify-between">
              Last export size
              <strong>
                {backupSize < 1024 * 1024
                  ? Math.ceil(backupSize / 1024) + ' KB'
                  : (backupSize / 1024 / 1024).toFixed(2) + ' MB'}
              </strong>
            </div>
          )}
          <div className="data-row tw:justify-between">
            Cards updated since export<strong>{changes}</strong>
          </div>
        </div>
      )}
      <div className="wallet-panel">
        <button className="data-row tw:w-full" onClick={exportBackup} disabled={busy}>
          <Download size={20} />
          {busy ? 'Please wait…' : 'Export backup'}{' '}
          <ChevronRight className="tw:ml-auto" size={18} />
        </button>
        <label className="data-row tw:relative">
          <FileUp size={20} />
          Import backup <ChevronRight className="tw:ml-auto" size={18} />
          <input
            className="tw:absolute tw:inset-0 tw:w-full tw:opacity-0"
            type="file"
            accept=".pfolio,.json,application/json"
            onChange={selectBackup}
            disabled={busy}
          />
        </label>
      </div>
      <details>
        <summary>Encrypted backup options</summary>
        <button className="profile-secondary" onClick={shareBackup} disabled={busy}>
          <Share2 size={16} />
          Share encrypted backup
        </button>
        <p className="mobile-backup-footnote">
          Backups contain encrypted vault data. Keep your recovery key private and separate from the
          backup.
        </p>
      </details>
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
            {busy ? 'Restoring…' : 'Unlock and import backup'}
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
