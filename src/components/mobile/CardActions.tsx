import { ConfirmationSheet } from './ConfirmationSheet'
import { LayoutGrid, ListChecks, Plus, ScanLine } from 'lucide-react'
import type { Wallet } from './mobileData'
import { WalletSheet } from './WalletSheet'
import { PageHeader, CardBadge } from './WalletUI'
import { daysToRestore, recoveryDays } from './walletRecords'

export type CardAction = { type: 'add' } | { type: 'remove'; card: Wallet }

interface CardActionProps {
  action: CardAction
  onClose: () => void
  onList: () => void
  onTemplate: () => void
  onCreate: () => void
  onScan: () => void
  onRemove: (card: Wallet) => void
}

export function CardActionSheet({
  action,
  onClose,
  onList,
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
          {[
            {
              title: 'Quick list',
              description: 'Type or paste shopping items, tasks or notes.',
              Icon: ListChecks,
              open: onList,
            },
            {
              title: 'Use a template',
              description: 'Start with ID, Finance, Career and more.',
              Icon: LayoutGrid,
              open: onTemplate,
            },
            {
              title: 'Custom card',
              description: 'Name your card and add your own details.',
              Icon: Plus,
              open: onCreate,
            },
          ].map(({ title, description, Icon, open }) => (
            <button key={title} aria-label={title} onClick={() => proceed(open)}>
              <Icon size={20} />
              <span className="tw:py-1">
                {title}
                <small className="tw:block tw:font-normal">{description}</small>
              </span>
            </button>
          ))}
        </div>
        <button className="text-action tw:w-full tw:mt-3" onClick={() => proceed(onScan)}>
          <ScanLine size={17} /> Scan a document
        </button>
      </WalletSheet>
    )
  return (
    <ConfirmationSheet
      title={`Move ${action.card.title} to bin?`}
      message={`You can restore it with its files for ${recoveryDays} days.`}
      action="Move to recycle bin"
      destructive
      onDecision={(accepted) => (accepted ? proceed(() => onRemove(action.card)) : onClose())}
    />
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
                  {card.removedFrom &&
                    cards.some((item) => item.id === card.removedFrom?.parentId) && (
                      <small className="tw:block">
                        Restoring this also restores its parent card.
                      </small>
                    )}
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
