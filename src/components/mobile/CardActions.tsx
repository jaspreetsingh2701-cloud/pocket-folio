import { LayoutGrid, Plus, ScanLine, Trash2 } from 'lucide-react'
import type { Wallet } from './mobileData'
import { WalletSheet } from './WalletSheet'
import { PageHeader, CardBadge } from './WalletUI'
import { daysToRestore, recoveryDays } from './walletRecords'

export type CardAction = { type: 'add' } | { type: 'remove'; card: Wallet }

interface CardActionProps {
  action: CardAction
  onClose: () => void
  onTemplate: () => void
  onCreate: () => void
  onScan: () => void
  onRemove: (card: Wallet) => void
}

export function CardActionSheet({
  action,
  onClose,
  onTemplate,
  onCreate,
  onScan,
  onRemove,
}: CardActionProps) {
  function proceed(callback: () => void) {
    onClose()
    callback()
  }
  if (action.type === 'add')
    return (
      <WalletSheet title="Add a card" onClose={onClose}>
        <div className="wallet-panel action-list">
          <button onClick={() => proceed(onTemplate)}>
            <LayoutGrid size={17} />
            Choose a template
          </button>
          <button onClick={() => proceed(onCreate)}>
            <Plus size={17} />
            Start from scratch
          </button>
          <button onClick={() => proceed(onScan)}>
            <ScanLine size={17} />
            Scan a document
          </button>
        </div>
      </WalletSheet>
    )
  return (
    <WalletSheet title={`Move ${action.card.title} to bin?`} onClose={onClose}>
      <p>You can restore it with its files for {recoveryDays} days.</p>
      <button
        className="primary-action tw:my-4"
        onClick={() => proceed(() => onRemove(action.card))}
      >
        <Trash2 size={17} />
        Move to recycle bin
      </button>
      <button className="profile-secondary" onClick={onClose}>
        Cancel
      </button>
    </WalletSheet>
  )
}

interface BinProps {
  cards: Wallet[]
  now: number
  onBack: () => void
  onRestore: (card: Wallet) => void
}
export function RecycleBin({ cards, now, onBack, onRestore }: BinProps) {
  return (
    <main className="mobile-content">
      <PageHeader title="Recycle bin" onBack={onBack} />
      <p className="muted tw:mb-4">
        Deleted cards and their files stay here for {recoveryDays} days.
      </p>
      {!cards.length ? (
        <p>Your bin is empty.</p>
      ) : (
        <div className="wallet-panel">
          {cards.map((card) => {
            const days = daysToRestore(card, now)
            return (
              <div className="data-row" key={card.id}>
                <CardBadge card={card} />
                <span className="tw:flex-1">
                  <strong>{card.title}</strong>
                  {days !== null && (
                    <small className="tw:block">
                      {days} {days === 1 ? 'day' : 'days'} left
                    </small>
                  )}
                </span>
                <button className="text-action" onClick={() => onRestore(card)}>
                  Restore
                </button>
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}
