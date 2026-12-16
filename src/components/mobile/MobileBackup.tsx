import { useState, type ChangeEvent } from 'react'
import { unlockVault, type VaultDescriptor, type VaultSession } from '../../security/vaultLifecycle'
import { Download, FileUp, ShieldCheck } from 'lucide-react'
import { exportEncryptedBackup, parseEncryptedBackup, restoreEncryptedBackup } from './mobileDatabase'

interface Props {
  session: VaultSession
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

export function MobileBackup({ session, onRestored }: Props) {
  const [serialized, setSerialized] = useState('')
  const [backupVault, setBackupVault] = useState<VaultDescriptor | null>(null)
  const [password, setPassword] = useState('')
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
      anchor.download = `pocket-folio-backup-${new Date().toISOString().slice(0, 10)}.pfolio`
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('Encrypted backup downloaded. Store it somewhere private.')
    } catch {
      setError('Could not create a backup. Keep the app open and try again.')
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
    setSerialized('')
    setBackupVault(null)
    if (!file) return
    if (file.size > 50 * 1024 * 1024) {
      setError('Backup files must be 50 MB or smaller.')
      return
    }
    try {
      const contents = await file.text()
      const parsed = parseEncryptedBackup(contents)
      setSerialized(contents)
      setBackupVault(parsed.vault)
    } catch {
      setError('This file is not a supported Pocket Folio backup.')
    }
  }

  const restoreBackup = async () => {
    if (!backupVault || !serialized || !password) return
    setBusy(true)
    setError('')
    setMessage('')
    let importedSession: VaultSession | undefined
    let restoreCommitted = false
    try {
      importedSession = await unlockVault(backupVault, password)
      if (!window.confirm('Replace the vault currently on this device with the selected backup? This cannot be undone.')) {
        importedSession.lock()
        importedSession = undefined
        return
      }
      const restoredVault = await restoreEncryptedBackup(serialized, importedSession)
      restoreCommitted = true
      await onRestored(restoredVault, importedSession)
      setSerialized('')
      setBackupVault(null)
      setPassword('')
      setMessage('Backup restored successfully.')
    } catch {
      importedSession?.lock()
      setError(restoreCommitted
        ? 'The backup was restored, but the screen could not refresh. Reopen the app to load it.'
        : 'Could not unlock or restore this backup. Your current vault was not replaced.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mobile-backup" aria-labelledby="backup-heading">
      <div className="mobile-backup-heading"><ShieldCheck size={18} /><div><h2 id="backup-heading">Encrypted backup</h2><p>Move your vault between devices without cloud sync.</p></div></div>
      <button className="mobile-backup-action" onClick={exportBackup} disabled={busy}><Download size={16} />{busy ? 'Please wait…' : 'Download encrypted backup'}</button>
      <label className="mobile-backup-action secondary"><FileUp size={16} />Choose backup file<input type="file" accept=".pfolio,.json,application/json" onChange={selectBackup} disabled={busy} /></label>
      {backupVault && <div className="mobile-backup-restore">
        <p>Backup found. Enter the master password used when this backup was created.</p>
        <label htmlFor="backup-password">Backup master password</label>
        <input id="backup-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <button onClick={restoreBackup} disabled={busy || !password}>{busy ? 'Restoring…' : 'Unlock and restore backup'}</button>
      </div>}
      {message && <p className="mobile-backup-message" role="status">{message}</p>}
      {error && <p className="mobile-backup-error" role="alert">{error}</p>}
      <p className="mobile-backup-footnote">The file contains encrypted records and key wrappers, not readable profile data. Keep it private and retain your recovery key separately.</p>
    </section>
  )
}
