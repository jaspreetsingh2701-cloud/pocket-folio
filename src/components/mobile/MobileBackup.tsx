import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle'
import { useConfirmation } from './useConfirmation'
import type { Wallet } from './mobileData'
import { readLastBackup, readBackupSize, recordBackup, updatedCardsSince } from './backupReminder'
import { BackupActions } from './BackupActions'
import { BackupRecovery } from './BackupRecovery'

interface Props {
  cards: Wallet[]
  session: VaultSession
  onRestored: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
}

export function MobileBackup({ cards, session, onRestored }: Props) {
  const { t } = useLanguage()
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
  const [busy, setBusy] = useState(false)

  return (
    <section className="mobile-backup" aria-labelledby="backup-heading">
      <h2 id="backup-heading">{t('Backup & restore')}</h2>
      <BackupActions session={session} disabled={busy} onComplete={recordExport} />
      {lastBackup && (
        <p className="muted">
          {t('Last backup ·')} {new Date(lastBackup).toLocaleString()}
          {backupSize !== null && ' · ' + Math.ceil(backupSize / 1024).toLocaleString() + ' KB'}
          {changes > 0 && (
            <span className="tw:block">
              {changes} {changes === 1 ? t('card') : t('cards')} {t('updated since then')}
            </span>
          )}
        </p>
      )}
      <BackupRecovery
        destination={{ session, ask }}
        busy={busy}
        setBusy={setBusy}
        onRestored={onRestored}
      />
    </section>
  )
}
