import { useState, type TouchEvent } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  Plus,
  RotateCcw,
  Pin,
  PinOff,
  Ellipsis,
  ArrowLeftRight,
  Trash2,
} from 'lucide-react'
import type { Wallet } from './mobileData'
import { CardLink, PageHeader, CardBadge, IconButton } from './WalletUI'
import { WalletSheet } from './WalletSheet'
import { activeCards, pinLimit } from './walletDisplay'
interface Props {
  compact: boolean
  onDelete: (card: Wallet) => void
  onBack: () => void
  cards: Wallet[]
  onOpen: (wallet: Wallet) => void
  onAdd: () => void
  onReorder: (cards: Wallet[]) => void
  onTogglePin: (wallet: Wallet, replace?: string) => void
  onDuplicate: (wallet: Wallet) => void
  onArchive: (wallet: Wallet) => void
  onRestore: (wallet: Wallet) => void
}

export function MobileAllCards({
  compact,
  onDelete,
  onBack,
  cards,
  onOpen,
  onAdd,
  onReorder,
  onTogglePin,
  onDuplicate,
  onArchive,
  onRestore,
}: Props) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const active = activeCards(cards)
  const pins = active.filter((card) => card.pinned)
  const [options, setOptions] = useState<Wallet | null>(null)
  const [replacement, setReplacement] = useState<Wallet | null>(null)
  const [showPins, setShowPins] = useState(false)
  function requestPin(card: Wallet) {
    if (!card.pinned && pins.length >= pinLimit) setReplacement(card)
    else onTogglePin(card)
  }
  function act(callback: (card: Wallet) => void) {
    if (options) callback(options)
    setOptions(null)
  }
  const archived = cards.filter((card) => card.archived)

  const reorder = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null)
      return
    }
    const next = [...active]
    const from = next.findIndex((card) => card.id === draggedId)
    const to = next.findIndex((card) => card.id === targetId)
    if (from < 0 || to < 0 || !!next[from].pinned !== !!next[to].pinned) {
      setDraggedId(null)
      return
    }
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorder([...next, ...archived])
    setDraggedId(null)
  }

  const moveByKeyboard = (cardId: string, direction: -1 | 1) => {
    const next = [...active]
    const from = next.findIndex((card) => card.id === cardId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= next.length || !!next[from].pinned !== !!next[to].pinned) return
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorder([...next, ...archived])
  }

  const finishTouchDrag = (event: TouchEvent<HTMLSpanElement>) => {
    const touch = event.changedTouches[0]
    if (!touch) {
      setDraggedId(null)
      return
    }
    const target = document
      .elementFromPoint(touch.clientX, touch.clientY)
      ?.closest<HTMLElement>('[data-card-id]')
    const targetId = target?.dataset.cardId
    if (targetId) reorder(targetId)
    else setDraggedId(null)
  }

  return (
    <main className="mobile-content">
      <PageHeader
        title="All cards"
        onBack={onBack}
        action={
          <button className="text-action" onClick={onAdd}>
            <Plus size={16} />
            Add card
          </button>
        }
      />
      <div className="tw:flex tw:items-center tw:justify-between tw:mb-3">
        <small>{active.length} cards</small>
        <button className="soft-button" onClick={() => setShowPins(true)}>
          <Pin size={16} />
          {pins.length} of {pinLimit} pinned
        </button>
      </div>
      <div className={compact ? 'wallet-panel manage-list' : ''}>
        {active.map((card) => (
          <div
            key={card.id}
            className={compact ? 'manage-row' : ''}
            data-card-id={card.id}
            draggable
            onDragStart={() => setDraggedId(card.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => reorder(card.id)}
            onDragEnd={() => setDraggedId(null)}
          >
            <CardLink card={card} compact={compact} manage onOpen={() => onOpen(card)} />
            <div className={compact ? 'inline-actions' : 'card-actions'}>
              {!compact && (
                <button
                  className="card-drag-handle"
                  onClick={() => setOptions(card)}
                  onTouchStart={() => setDraggedId(card.id)}
                  onTouchEnd={finishTouchDrag}
                  onTouchCancel={() => setDraggedId(null)}
                >
                  <GripVertical size={17} />
                  Move
                </button>
              )}
              <button
                aria-label={(card.pinned ? 'Unpin ' : 'Pin ') + card.title}
                aria-pressed={!!card.pinned}
                onClick={() => requestPin(card)}
              >
                {card.pinned ? <PinOff size={16} /> : <Pin size={16} />}
                {!compact && (card.pinned ? 'Unpin' : 'Pin')}
              </button>
              <IconButton label={card.title + ' options'} onClick={() => setOptions(card)}>
                <Ellipsis size={18} />
              </IconButton>
            </div>
          </div>
        ))}
      </div>
      {!!archived.length && (
        <section className="archived-cards-section">
          <h2>Archived cards</h2>
          {archived.map((card) => (
            <div key={card.id} className="tw:mt-3">
              <CardLink card={card} compact={compact} onOpen={() => onOpen(card)} />
              <button className="text-action" onClick={() => onRestore(card)}>
                <RotateCcw size={16} />
                Restore
              </button>
            </div>
          ))}
        </section>
      )}
      {options && (
        <WalletSheet title={options.title} onClose={() => setOptions(null)}>
          <div className="wallet-panel action-list">
            <button onClick={() => act(requestPin)}>
              <Pin size={17} />
              {options.pinned ? 'Unpin' : 'Pin'} card
            </button>
            {([-1, 1] as const).map((direction) => {
              const adjacent = active[active.indexOf(options) + direction]
              return (
                <button
                  key={direction}
                  disabled={!adjacent || !!adjacent.pinned !== !!options.pinned}
                  onClick={() => act((card) => moveByKeyboard(card.id, direction))}
                >
                  {direction === -1 ? <ArrowUp size={17} /> : <ArrowDown size={17} />}Move{' '}
                  {direction === -1 ? 'up' : 'down'}
                </button>
              )
            })}
            {!['id', 'pay', 'pf', 'work'].includes(options.id) && (
              <>
                <button onClick={() => act(onDuplicate)}>
                  <Copy size={17} />
                  Duplicate
                </button>
                <button onClick={() => act(onArchive)}>
                  <Archive size={17} />
                  Archive
                </button>
                <button className="danger" onClick={() => act(onDelete)}>
                  <Trash2 size={17} />
                  Move to recycle bin
                </button>
              </>
            )}
          </div>
        </WalletSheet>
      )}
      {(replacement || showPins) && (
        <WalletSheet
          title={replacement ? 'Pin limit reached' : 'Pinned cards'}
          onClose={() => {
            setReplacement(null)
            setShowPins(false)
          }}
        >
          <p className="tw:mb-4">
            You can pin up to {pinLimit} cards.{' '}
            {replacement && (
              <>
                Choose one to replace with <strong>{replacement.title}</strong>.
              </>
            )}
          </p>
          <div className="wallet-panel action-list">
            {pins.map((card) => (
              <button
                key={card.id}
                onClick={() => {
                  if (replacement) onTogglePin(replacement, card.id)
                  else onTogglePin(card)
                  setReplacement(null)
                  setShowPins(false)
                }}
              >
                <CardBadge card={card} />
                <span className="tw:flex-1">{card.title}</span>
                {replacement ? <ArrowLeftRight size={17} /> : <PinOff size={17} />}
              </button>
            ))}
          </div>
          {replacement && (
            <button className="primary-action tw:mt-4" onClick={() => setReplacement(null)}>
              Keep current pins
            </button>
          )}
        </WalletSheet>
      )}
    </main>
  )
}
