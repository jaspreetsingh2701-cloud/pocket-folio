import { useState, type ChangeEvent } from 'react'
import { unlockVault, unlockVaultWithRecoveryKey, type VaultDescriptor, type VaultSession } from '../../security/vaultLifecycle'
import { Download, FileUp, Share2, ShieldCheck } from 'lucide-react'
import { exportEncryptedBackup, parseEncryptedBackup, restoreEncryptedBackup } from './mobileDatabase'

interface Props {
  session: VaultSession
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

type UnlockMethod = 'password' | 'recovery'

export function MobileBackup({ session, onRestored }: Props) {
  const [serialized, setSerialized] = useState('')
  const [backupVault, setBackupVault] = useState<VaultDescriptor | null>(null)
  const [backupFileInfo, setBackupFileInfo] = useState<{ name: string; size: number; lastModified: number } | null>(null)
  const [backupArchiveInfo, setBackupArchiveInfo] = useState<{ version: number; createdAt: string; recordCount: number } | null>(null)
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
      anchor.download = `pocket-folio-backup-${new Date().toISOString().slice(0, 10)}.pfolio`
      anchor.click()
      URL.revokeObjectURL(url)
      const sizeMb = new TextEncoder().encode(contents).byteLength / (1024 * 1024)
      setMessage('Encrypted backup exported (' + sizeMb.toFixed(2) + ' MB). Store it somewhere private.')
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
      const filename = 'pocket-folio-backup-' + new Date().toISOString().slice(0, 10) + '.pfolio'
      const file = new File([contents], filename, { type: 'application/octet-stream' })
      const shareApi = navigator as Navigator & { share?: (data: ShareData) => Promise<void>; canShare?: (data: ShareData) => boolean }
      if (shareApi.share && shareApi.canShare?.({ files: [file] })) {
        await shareApi.share({ files: [file], title: 'Pocket Folio encrypted backup', text: 'Encrypted Pocket Folio vault backup. Keep your recovery key separate.' })
        setMessage('Share sheet opened for encrypted backup (' + (file.size / (1024 * 1024)).toFixed(2) + ' MB). Choose an available app.')
      } else {
        const url = URL.createObjectURL(file)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = filename
        anchor.click()
        URL.revokeObjectURL(url)
        setMessage('File sharing is not supported here, so the encrypted backup was downloaded instead.')
      }
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError') setMessage('Sharing cancelled. Your vault was not changed.')
      else setError('Could not share the backup. Try exporting it and sharing the downloaded file manually.')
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
      setBackupArchiveInfo({ version: parsed.formatVersion, createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : 'Unknown', recordCount: parsed.records.length })
    } catch {
      setError('This file is not a supported Pocket Folio backup.')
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
      importedSession = unlockMethod === 'password'
        ? await unlockVault(backupVault, password)
        : await unlockVaultWithRecoveryKey(backupVault, recoveryKey.trim())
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
      setBackupFileInfo(null)
      setBackupArchiveInfo(null)
      setPassword('')
      setRecoveryKey('')
      setMessage('Encrypted backup imported successfully.')
    } catch {
      importedSession?.lock()
      setError(restoreCommitted
        ? 'The backup was restored, but the screen could not refresh. Reopen the app to load it.'
        : 'Could not unlock or restore this backup. Your current vault was not replaced.')
    } finally {
      setBusy(false)
    }
  }

  const hasCredential = unlockMethod === 'password' ? Boolean(password) : Boolean(recoveryKey.trim())

  return (
    <section className="mobile-backup" aria-labelledby="backup-heading">
      <div className="mobile-backup-heading"><ShieldCheck size={18} /><div><h2 id="backup-heading">Encrypted backup</h2><p>Move your vault between devices without cloud sync.</p></div></div>
      <button className="mobile-backup-action" onClick={exportBackup} disabled={busy}><Download size={16} />{busy ? 'Please wait…' : 'Export encrypted backup'}</button>
      <button className="mobile-backup-action secondary" onClick={shareBackup} disabled={busy}><Share2 size={16} />Share encrypted backup</button>
      <label className="mobile-backup-action secondary"><FileUp size={16} />Import encrypted backup<input type="file" accept=".pfolio,.json,application/json" onChange={selectBackup} disabled={busy} /></label>
      {backupVault && <div className="mobile-backup-restore">
        <p>Encrypted backup selected. Enter the credential used when this backup was created.</p>
        {backupFileInfo && <p className="backup-file-metadata"><strong>{backupFileInfo.name}</strong><br />{(backupFileInfo.size / (1024 * 1024)).toFixed(2)} MB · Modified {new Date(backupFileInfo.lastModified).toLocaleString()}</p>}
        {backupArchiveInfo && <p className="backup-file-metadata">Backup version {backupArchiveInfo.version} · Created {backupArchiveInfo.createdAt === 'Unknown' ? 'date unavailable' : new Date(backupArchiveInfo.createdAt).toLocaleString()} · {backupArchiveInfo.recordCount} encrypted records</p>}
        <div className="mobile-backup-methods" role="group" aria-label="Backup unlock method">
          <button type="button" aria-pressed={unlockMethod === 'password'} onClick={() => { setUnlockMethod('password'); setError('') }}>Master password</button>
          <button type="button" aria-pressed={unlockMethod === 'recovery'} onClick={() => { setUnlockMethod('recovery'); setError('') }}>Recovery key</button>
        </div>
        {unlockMethod === 'password' ? <>
          <label htmlFor="backup-password">Backup password</label>
          <input id="backup-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </> : <>
          <label htmlFor="backup-recovery-key">Backup recovery key</label>
          <input id="backup-recovery-key" type="password" autoComplete="off" value={recoveryKey} onChange={(event) => setRecoveryKey(event.target.value)} />
        </>}
        <button onClick={restoreBackup} disabled={busy || !hasCredential}>{busy ? 'Restoring…' : 'Unlock and import backup'}</button>
      </div>}
      {message && <p className="mobile-backup-message" role="status">{message}</p>}
      {error && <p className="mobile-backup-error" role="alert">{error}</p>}
      <p className="mobile-backup-footnote">The file contains encrypted records and key wrappers, not readable profile data. Keep your recovery key private and separate from the backup.</p>
    </section>
  )
}
