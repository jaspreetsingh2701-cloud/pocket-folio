import type { Confirmation } from './useConfirmation'
import { WalletSheet } from './WalletSheet'

export function ConfirmationSheet({
  title,
  message,
  action,
  destructive,
  onDecision,
}: Confirmation & { onDecision: (accepted: boolean) => void }) {
  const cancel = () => onDecision(false)
  return (
    <WalletSheet title={title} onClose={cancel}>
      <p className="muted tw:wrap-anywhere">{message}</p>
      <div className="confirmation-actions">
        <button className="soft-button" onClick={cancel}>
          Cancel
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
