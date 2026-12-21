import { useState } from 'react'
import {
  CalendarClock,
  ChevronRight,
  ChevronUp,
  Layers,
  Pin,
  Plus,
  Search,
  Settings,
} from 'lucide-react'
import type { FormTemplate, Wallet } from './mobileData'
import { MobileWalletLeatherPocket, WalletLining } from './MobileWalletLeatherPocket'
import { CardLink, IconButton, WalletCard } from './WalletUI'
import { activeCards, pinLimit } from './walletDisplay'

interface HeaderProps {
  userName: string
  onProfile: () => void
  onSearch: () => void
  onSchedule: () => void
  onSettings: () => void
}

export function WalletHomeHeader({
  userName,
  onProfile,
  onSearch,
  onSettings,
  onSchedule,
}: HeaderProps) {
  return (
    <header className="folio-header tw:flex tw:items-center tw:gap-2">
      <div className="folio-name tw:min-w-0 tw:flex-1">
        <p>Personal vault</p>
        <h1>
          <button onClick={onProfile} title="All details">
            {userName}’s pocket
          </button>
        </h1>
      </div>
      <IconButton label="Schedule" onClick={onSchedule}>
        <CalendarClock size={19} />
      </IconButton>
      <IconButton label="Search" onClick={onSearch}>
        <Search size={19} />
      </IconButton>
      <IconButton label="Settings" onClick={onSettings}>
        <Settings size={19} />
      </IconButton>
    </header>
  )
}

interface Props {
  compact: boolean
  cards: Wallet[]
  selectedCount: number
  expiryCount: number
  onOpen: (card: Wallet) => void
  sets: FormTemplate[]
  onGrabSet: (id: string) => void
  onForms: () => void
  onNewForm: () => void
  onShowAllCards: () => void
  onAddCard: () => void
  onReview: () => void
  onClear: () => void
  onExpiry: () => void
}

export function MobileWalletHome(props: Props) {
  const {
    cards,
    compact,
    onOpen,
    onGrabSet,
    onShowAllCards,
    onNewForm,
    onForms,
    onClear,
    onReview,
    onAddCard,
    selectedCount,
  } = props
  const [expanded, setExpanded] = useState(false)
  const active = activeCards(cards)
  const visible = active.slice(0, 5)
  const remaining = active.length - visible.length
  const pinned = active.filter((card) => card.pinned)
  const emptyState = !active.length && (
    <div className="tw:relative tw:my-auto tw:px-4 tw:py-12 tw:text-center">
      <h2>{cards.length ? 'All cards are archived' : 'No cards in your wallet'}</h2>
      <p>
        {cards.length
          ? 'Open All cards to unarchive a card.'
          : 'Choose Add card to get started, or check the Recycle bin in Settings.'}
      </p>
    </div>
  )
  const sets = props.sets.map((set) => (
    <button className="tw:min-w-0" key={set.id} onClick={() => onGrabSet(set.id)}>
      <span className="tw:truncate">{set.name}</span>
    </button>
  ))
  const footer = (
    <footer className={compact ? 'compact-footer' : 'folio-footer'}>
      {selectedCount ? (
        <>
          <button onClick={onReview} aria-live="polite">
            {selectedCount} picked <ChevronUp size={15} />
          </button>
          <button onClick={onClear}>Clear</button>
          <button onClick={onReview}>Review</button>
        </>
      ) : (
        <>
          <button onClick={onShowAllCards}>
            {compact ? <Layers size={17} /> : null}
            {!compact && remaining
              ? `+${remaining} more ${remaining === 1 ? 'card' : 'cards'}`
              : 'All cards'}
            {!compact && <ChevronRight size={16} />}
          </button>
          <button onClick={onAddCard}>
            <Plus size={17} />
            Add card
          </button>
        </>
      )}
    </footer>
  )
  const renderRows = (items: Wallet[]) =>
    items.length > 0 && (
      <div className="wallet-panel">
        {items.map((card) => (
          <CardLink key={card.id} compact card={card} onOpen={() => onOpen(card)} />
        ))}
      </div>
    )
  if (compact)
    return (
      <main className="compact-home">
        <div className="compact-scroll">
          {pinned.length > 0 && (
            <>
              <div className="compact-heading">
                <strong>
                  <Pin size={14} />
                  Pinned
                </strong>
                <button onClick={onShowAllCards}>
                  {pinned.length} of {pinLimit}
                </button>
              </div>
              {renderRows(pinned)}
            </>
          )}
          <div className="compact-heading">
            <strong>{pinned.length ? 'Other cards' : 'My cards'}</strong>
            <small>{active.length - pinned.length} cards</small>
          </div>
          {emptyState}
          {renderRows(active.filter((card) => !card.pinned))}
          <button className="text-action tw:w-full" onClick={props.onExpiry}>
            <CalendarClock size={17} />
            Document expiry <small className="tw:ml-auto">{props.expiryCount} alerts</small>
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="compact-bank">
          <button
            className="tw:flex tw:items-center tw:justify-between tw:w-full tw:min-h-11"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
          >
            <h2>Grab a set</h2>
            <ChevronUp size={19} className={expanded ? 'tw:rotate-180' : ''} />
          </button>
          {expanded && (
            <>
              <div className="quick-sets tw:grid tw:grid-cols-2 tw:gap-2">{sets}</div>
              <div className="tw:flex tw:justify-between">
                <button className="text-action" onClick={onForms}>
                  <Layers size={16} />
                  My sets
                </button>
                <button className="text-action" onClick={onNewForm}>
                  <Plus size={16} />
                  New
                </button>
              </div>
            </>
          )}
          {footer}
        </div>
      </main>
    )
  return (
    <main className="folio-home">
      <section className="folio-stack" aria-label="Your cards">
        <WalletLining />
        {emptyState}
        {visible.map((card) => (
          <div className="folio-slot" key={card.id}>
            <button aria-label={`Open ${card.title}`} onClick={() => onOpen(card)}>
              <WalletCard card={card} variant="stack" />
            </button>
          </div>
        ))}
      </section>
      <section className="folio-pocket" aria-label="My sets">
        <MobileWalletLeatherPocket />
        <button className="set-title" onClick={onForms}>
          <h2>Grab a set</h2>
          <Layers size={19} />
        </button>
        {sets.length > 0 && <div className="folio-sets">{sets.slice(0, 2)}</div>}
        <div className="folio-sets">
          {sets.slice(2)}
          {!sets.length && <button onClick={onForms}>Pin a set</button>}
          <button onClick={onNewForm} aria-label="New set">
            <Plus size={14} /> New
          </button>
        </div>
        {footer}
      </section>
    </main>
  )
}
