import { useLanguage } from '../i18n/language'
import type { Confirmation } from './useConfirmation'
import { WalletSheet } from './WalletSheet'

export function ConfirmationSheet({
  title,
  message,
  action,
  destructive,
  onDecision,
}: Confirmation & { onDecision: (accepted: boolean) => void }) {
  const { t } = useLanguage()
  const cancel = () => onDecision(false)
  return (
    <WalletSheet title={title} onClose={cancel}>
      <p className="muted tw:wrap-anywhere">{message}</p>
      <div className="confirmation-actions">
        <button className="soft-button" onClick={cancel}>
          {t('Cancel')}
        </button>
        <button
          className="primary-action"
          data-destructive={destructive}
          onClick={() => onDecision(true)}
        >
          {action}
        </button>
      </div>
    </WalletSheet>
  )
}
