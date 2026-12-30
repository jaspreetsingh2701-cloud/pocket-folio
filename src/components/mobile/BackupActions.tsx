import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import type { VaultSession } from '../../security/vaultLifecycle'
import { exportEncryptedBackup, VaultConflictError } from './mobileDatabase'
import { deliverBackup } from './backupDelivery'
import { WalletSheet } from './WalletSheet'

interface Props {
  session: VaultSession
  disabled: boolean
  onComplete: (file: File) => void
}

export function BackupActions({ session, disabled, onComplete }: Props) {
  const { t } = useLanguage()
  const [file, setFile] = useState<File>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function close() {
    setFile(undefined)
    setMessage('')
    setError('')
  }

  async function create() {
    close()
    setBusy(true)
    try {
      const contents = await exportEncryptedBackup(session)
      const name = `pocket-vault-backup-${new Date().toISOString().slice(0, 10)}.pfolio`
      setFile(new File([contents], name, { type: 'application/octet-stream' }))
    } catch (error) {
      setError(
        error instanceof VaultConflictError
          ? 'Another tab changed this vault. Review your edits before creating a backup.'
          : 'Couldn’t create the backup. Keep Pocket Vault open and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function deliver(destination: 'save' | 'share') {
    if (!file) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const result = await deliverBackup(file, destination)
      if (result === 'cancelled') {
        setMessage(destination === 'share' ? 'Sharing cancelled.' : 'Saving cancelled.')
        return
      }
      if (result === 'unsupported') {
        setError(
          'This device can’t share this file directly. Choose Save to device, then share the file from Downloads.',
        )
        return
      }
      if (result === 'chooser') {
        setMessage('Choose an app to finish sharing. Save a copy if you need one on this device.')
        return
      }
      onComplete(file)
      setFile(undefined)
      setMessage(
        {
          saved: 'Encrypted backup saved.',
          download: 'Download started. Check Downloads for your .pfolio file.',
          shared: 'Backup handed to the sharing app. Check there to confirm it was sent.',
        }[result],
      )
    } catch {
      setError(
        destination === 'share'
          ? 'Couldn’t share this backup. Choose Save to device, then share the saved file from your files app.'
          : 'Couldn’t save this backup. Check available storage and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  const feedback = (
    <>
      {message && (
        <p className="tw:mt-3" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mobile-backup-error tw:mt-3" role="alert">
          {error}
        </p>
      )}
    </>
  )

  return (
    <div className="wallet-panel backup-actions tw:mb-3">
      <h3 className="tw:font-semibold tw:mb-1">{t('Encrypted backup')}</h3>
      <p>
        {t(
          'One file holds all your profiles, cards and attachments. Keep your recovery key separate.',
        )}{' '}
      </p>
      <button className="primary-action" onClick={create} disabled={disabled || busy}>
        {busy && !file ? t('Creating backup…') : t('Create backup')}
      </button>
      {file ? (
        <WalletSheet
          title={t('Backup ready')}
          onClose={() => {
            if (!busy) close()
          }}
        >
          <p className="muted tw:mb-4 tw:wrap-anywhere">
            {file.name} · {Math.max(1, Math.ceil(file.size / 1024)).toLocaleString()} KB
          </p>
          <div className="wallet-panel action-list">
            <button disabled={busy} onClick={() => deliver('save')}>
              <Download size={18} />
              {t('Save to device')}
            </button>
            <button disabled={busy} onClick={() => deliver('share')}>
              <Share2 size={18} />
              {t('Share with another app')}
            </button>
          </div>
          {feedback}
        </WalletSheet>
      ) : (
        feedback
      )}
    </div>
  )
}
