import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { StoragePanel, type StorageProps } from './StoragePanel'
import { WalletSheet } from './WalletSheet'

interface Props {
  issue: string
  storage: StorageProps
  onRetry: () => void
}

export function SaveWarning({ issue, storage, onRetry }: Props) {
  const { t } = useLanguage()
  const [view, setView] = useState<'warning' | 'minimized' | 'storage'>('warning')
  if (view === 'minimized')
    return (
      <button
        aria-live="polite"
        className="mobile-toast mobile-toast-error"
        onClick={() => setView('warning')}
      >
        {t('Changes unsaved · Review')}
      </button>
    )
  const managing = view === 'storage'
  return (
    <WalletSheet
      title={managing ? t('Manage storage') : issue}
      onClose={() => setView('minimized')}
    >
      <div className={managing ? '' : 'save-warning'}>
        <p role="alert">
          {managing ? issue + '. ' : ''}
          {t('Changes are unsaved. Keep the app open.')}
        </p>
        {managing ? (
          <StoragePanel {...storage} />
        ) : (
          <p className="muted">{t('Check the limit or remove large files, then retry.')}</p>
        )}
        <div className="tw:flex tw:gap-3 tw:mt-3">
          {!managing && (
            <button className="soft-button" onClick={() => setView('storage')}>
              {t('Manage storage')}
            </button>
          )}
          <button
            className="text-action"
            onClick={() => {
              setView('warning')
              onRetry()
            }}
          >
            {t('Retry save')}
          </button>
        </div>
      </div>
    </WalletSheet>
  )
}
