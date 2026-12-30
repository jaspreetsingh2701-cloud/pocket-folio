import { LanguageButton } from '../i18n/LanguageButton'
import { useLanguage } from '../i18n/language'
import { VoiceButton } from '../search/VoiceButton'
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
  onSearch: (text?: string) => void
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
  const { hi, t } = useLanguage()
  return (
    <>
      <header className="folio-header tw:flex tw:items-center tw:gap-2">
        <div className="folio-name tw:min-w-0 tw:flex-1">
          <p>{t('Personal vault')}</p>
          <h1>
            <button onClick={onProfile} title={t('All details')}>
              {userName}
              {hi ? ' का वॉल्ट' : '’s pocket'}
            </button>
          </h1>
        </div>
        <IconButton label={t('Schedule')} onClick={onSchedule}>
          <CalendarClock size={19} />
        </IconButton>
        <LanguageButton />
        <IconButton label={t('Settings')} onClick={onSettings}>
          <Settings size={19} />
        </IconButton>
      </header>
      <div className="home-search">
        <button className="search-box-wallet" aria-label={t('Search')} onClick={() => onSearch()}>
          <Search size={18} />
          {t('Search cards and files')}
        </button>
        <VoiceButton onType={() => onSearch()} onSearch={onSearch} />
      </div>
    </>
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
  const { t, hi } = useLanguage()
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
      <h2>{cards.length ? t('All cards are archived') : t('No cards in your wallet')}</h2>
      <p>
        {cards.length
          ? t('Open All cards to unarchive a card.')
          : t('Choose Add card to get started, or check the Recycle bin in Settings.')}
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
          <span aria-live="polite" className="tw:mr-auto">
            {selectedCount} {t('selected')}
          </span>
          <button onClick={onClear}>{t('Clear')}</button>
          <button onClick={onReview}>{t('Review')}</button>
        </>
      ) : (
        <>
          <button onClick={onShowAllCards}>
            {compact ? <Layers size={17} /> : null}
            {!compact && remaining
              ? hi
                ? `+${remaining} और कार्ड`
                : `+${remaining} more ${remaining === 1 ? 'card' : 'cards'}`
              : t('All cards')}
            {!compact && <ChevronRight size={16} />}
          </button>
          <button onClick={onAddCard}>
            <Plus size={17} />
            {t('Add card')}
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
                  {t('Pinned')}
                </strong>
                <button onClick={onShowAllCards}>
                  {pinned.length} {t('of')} {pinLimit}
                </button>
              </div>
              {renderRows(pinned)}
            </>
          )}
          <div className="compact-heading">
            <strong>{pinned.length ? t('Other cards') : t('My cards')}</strong>
            <small>
              {active.length - pinned.length} {t('cards')}
            </small>
          </div>
          {emptyState}
          {renderRows(active.filter((card) => !card.pinned))}
          <button className="text-action tw:w-full" onClick={props.onExpiry}>
            <CalendarClock size={17} />
            {t('Document expiry')}{' '}
            <small className="tw:ml-auto">
              {props.expiryCount} {t('alerts')}
            </small>
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="compact-bank">
          <button
            className="tw:flex tw:items-center tw:justify-between tw:w-full tw:min-h-11"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
          >
            <h2>{t('Grab a set')}</h2>
            <ChevronUp size={19} className={expanded ? 'tw:rotate-180' : ''} />
          </button>
          {expanded && (
            <>
              <div className="quick-sets tw:grid tw:grid-cols-2 tw:gap-2">{sets}</div>
              <div className="tw:flex tw:justify-between">
                <button className="text-action" onClick={onForms}>
                  <Layers size={16} />
                  {t('My sets')}
                </button>
                <button className="text-action" onClick={onNewForm}>
                  <Plus size={16} />
                  {t('New')}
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
      <section className="folio-stack" aria-label={t('Your cards')}>
        <WalletLining />
        {emptyState}
        {visible.map((card) => (
          <div className="folio-slot" key={card.id}>
            <button
              aria-label={hi ? `${card.title} खोलें` : `Open ${card.title}`}
              onClick={() => onOpen(card)}
            >
              <WalletCard card={card} variant="stack" />
            </button>
          </div>
        ))}
      </section>
      <section className="folio-pocket" aria-label={t('My sets')}>
        <MobileWalletLeatherPocket />
        <button className="set-title" onClick={onForms}>
          <h2>{t('Grab a set')}</h2>
          <Layers size={19} />
        </button>
        {sets.length > 0 && <div className="folio-sets">{sets.slice(0, 2)}</div>}
        <div className="folio-sets">
          {sets.slice(2)}
          {!sets.length && <button onClick={onForms}>{t('Pin a set')}</button>}
          <button onClick={onNewForm} aria-label={t('New set')}>
            <Plus size={14} /> {t('New')}
          </button>
        </div>
        {footer}
      </section>
    </main>
  )
}
