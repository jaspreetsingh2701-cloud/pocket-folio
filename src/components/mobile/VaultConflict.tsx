import { useLanguage } from '../i18n/language'
import { useEffect, useRef, useState } from 'react'
import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle'
import { exportDraftBackup, type MobileAppData } from './mobileDatabase'
import { WalletSheet } from './WalletSheet'

interface Props {
  dirty: boolean
  data: MobileAppData
  vault: VaultDescriptor
  session: VaultSession
}

export function VaultConflict({ dirty, data, vault, session }: Props) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(dirty)
  const [discard, setDiscard] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const reloading = useRef(false)

  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      if (!reloading.current && session.isUnlocked) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, session])

  async function saveCopy() {
    setBusy(true)
    setMessage('')
    try {
      const { deliverBackup } = await import('./backupDelivery')
      const contents = await exportDraftBackup(data, vault, session)
      if (!session.isUnlocked) return
      const name = 'pocket-vault-edits-' + Date.now() + '.pfolio'
      const file = new File([contents], name, { type: 'application/octet-stream' })
      const result = await deliverBackup(file, 'save')
      setMessage(
        result === 'saved'
          ? 'Encrypted copy saved.'
          : result === 'download'
            ? 'Download started. Check Downloads before reloading.'
            : 'Copy not saved. Keep this tab open and try again.',
      )
    } catch {
      setMessage('Could not save a copy. Keep this tab open and try again.')
    } finally {
      setBusy(false)
    }
  }

  function close() {
    if (busy) return
    setDiscard(false)
    setMessage('')
    setOpen(false)
  }

  function reload() {
    reloading.current = true
    window.location.reload()
  }

  if (!open)
    return (
      <button
        className="mobile-toast mobile-toast-error"
        aria-live="polite"
        onClick={() => setOpen(true)}
      >
        {dirty ? t('Changes unsaved · Review') : t('Vault updated · Review')}
      </button>
    )
  return (
    <WalletSheet title={t('Changes in another tab')} onClose={close}>
      <div className="tw:grid tw:gap-3">
        {discard ? (
          <>
            <p role="alert">
              {t(
                'Reloading discards this tab’s edits. Check that you have saved anything you need.',
              )}{' '}
            </p>
            <button className="primary-action" onClick={() => setDiscard(false)}>
              {t('Keep editing')}
            </button>
            <button className="text-action danger" onClick={reload}>
              {t('Discard and reload')}
            </button>
          </>
        ) : (
          <>
            {dirty ? (
              <>
                <p role="alert">
                  {t(
                    'Your edits are only in this tab. Saving has paused to protect the newer vault.',
                  )}{' '}
                </p>
                <p className="muted">
                  {t(
                    'Save this tab’s full vault as a separate encrypted backup before reloading. The two copies won’t merge automatically.',
                  )}{' '}
                </p>
                <button className="primary-action" disabled={busy} onClick={saveCopy}>
                  {busy ? t('Saving…') : t('Save encrypted copy')}
                </button>
                {message && <p role="status">{message}</p>}
                <button className="soft-button" disabled={busy} onClick={close}>
                  {t('Review my edits')}
                </button>
              </>
            ) : (
              <p>
                {t(
                  'Another tab saved a newer version. Reload before editing. Any open forms will close.',
                )}{' '}
              </p>
            )}
            <button
              className="text-action"
              disabled={busy}
              onClick={() => (dirty ? setDiscard(true) : reload())}
            >
              {t('Load latest')}
            </button>
          </>
        )}
      </div>
    </WalletSheet>
  )
}
