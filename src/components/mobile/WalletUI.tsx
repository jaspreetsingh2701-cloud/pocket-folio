import { useLanguage } from '../i18n/language'
import { useBackAction } from './useBackAction'
import type { ReactNode, ComponentProps } from 'react'
import { CircleCheck, ChevronLeft, CreditCard, ChevronRight } from 'lucide-react'
import type { Wallet } from './mobileData'
import { cardIcons } from './cardIcons'
import { CardSummary } from '../i18n/CardSummary'

export function IconButton({
  label,
  children,
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      className="wallet-icon-button"
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  )
}

export function PageHeader({
  title,
  onBack,
  action,
}: {
  title: string
  onBack: () => void
  action?: ReactNode
}) {
  const { t } = useLanguage()
  useBackAction(onBack)
  return (
    <header className="page-header">
      <div className="tw:flex tw:items-center tw:justify-between">
        <IconButton label={t('Go back')} onClick={onBack}>
          <ChevronLeft size={20} />
        </IconButton>
        {action}
      </div>
      <h1>{title}</h1>
    </header>
  )
}

const defaults: Record<string, string> = {
  id: 'Contact',
  work: 'BriefcaseBusiness',
  pay: 'Wallet',
  pf: 'Landmark',
}
function CardIcon({ card }: { card: Wallet }) {
  const name = card.icon ?? defaults[card.id]
  const Icon = Object.hasOwn(cardIcons, name)
    ? cardIcons[name as keyof typeof cardIcons]
    : CreditCard
  return <Icon size={21} aria-hidden />
}
export function CardBadge({ card }: { card: Wallet }) {
  return (
    <span data-tone={card.tone} className="card-badge" aria-hidden>
      <CardIcon card={card} />
    </span>
  )
}

export function WalletCard({
  card,
  variant = 'full',
  accessory,
}: {
  card: Wallet
  accessory?: ReactNode
  variant?: 'full' | 'stack'
}) {
  const { t, cardTitle } = useLanguage()
  return (
    <span className={`saddle-card saddle-card--${variant}`} data-tone={card.tone}>
      {variant === 'full' && <span className="card-kicker">{t('Personal vault')}</span>}
      <strong className="engraved tw:truncate">{cardTitle(card)}</strong>
      {variant === 'full' && <span className="card-owner engraved tw:truncate">{card.owner}</span>}
      <span className="card-caption tw:truncate">
        <CardSummary card={card} />
      </span>
      {variant === 'stack' && card.icon && (
        <span className="stack-emblem">
          <CardIcon card={card} />
        </span>
      )}
      {variant === 'full' && (
        <span className="card-shield">{accessory || <CardIcon card={card} />}</span>
      )}
    </span>
  )
}
export function CardHeading({
  card,
  compact,
  accessory,
}: {
  card: Wallet
  compact: boolean
  accessory?: ReactNode
}) {
  const { cardTitle } = useLanguage()
  return compact ? (
    <div className="summary-heading tw:flex tw:items-center tw:gap-3">
      <CardBadge card={card} />
      <div>
        <h1>{cardTitle(card)}</h1>
        <small>
          <CardSummary card={card} />
        </small>
      </div>
      {accessory}
    </div>
  ) : (
    <WalletCard card={card} accessory={accessory} />
  )
}
export function CardLink({
  card,
  compact,
  onOpen,
  manage = false,
  current,
}: {
  card: Wallet
  compact: boolean
  onOpen: () => void
  manage?: boolean
  current?: boolean
}) {
  const { hi, t, cardTitle } = useLanguage()
  return (
    <button
      className={compact ? 'compact-card' : 'tw:block tw:w-full'}
      onClick={onOpen}
      aria-current={current}
      aria-label={hi ? `${cardTitle(card)} खोलें` : `${t('Open')} ${cardTitle(card)}`}
    >
      {compact ? (
        <>
          <span data-tone={card.tone} className="card-marker" />
          <span
            className={
              manage
                ? 'tw:grow tw:min-w-0'
                : 'tw:flex tw:items-center tw:justify-between tw:gap-2 tw:flex-1 tw:min-w-0'
            }
          >
            <strong className="tw:block tw:truncate">{cardTitle(card)}</strong>
            <small>
              <CardSummary card={card} />
            </small>
          </span>
          {!manage && (current ? <CircleCheck size={17} /> : <ChevronRight size={15} />)}
        </>
      ) : (
        <WalletCard card={card} accessory={current && <CircleCheck size={21} />} />
      )}
    </button>
  )
}

export function DetailAction({
  children,
  onClick,
  selecting,
}: {
  children: ReactNode
  onClick: () => void
  selecting: boolean
}) {
  return (
    <div className={selecting ? 'tw:mt-3 tw:text-center' : 'detail-action'}>
      <button className={selecting ? 'text-action' : 'primary-action'} onClick={onClick}>
        {children}
      </button>
    </div>
  )
}

export function SelectionBar({
  count,
  onCopy,
  onReview,
  onClear,
}: {
  count: number
  onCopy?: () => void
  onReview: () => void
  onClear: () => void
}) {
  const { t } = useLanguage()
  return (
    <div className="selection-bar tw:flex tw:items-center tw:gap-4">
      {onCopy ? (
        <button className="tw:mr-auto" onClick={onReview}>
          {t('Review')}
        </button>
      ) : (
        <span className="tw:mr-auto" aria-live="polite">
          {count} {t('selected')}
        </span>
      )}
      <button onClick={onClear}>{t('Clear')}</button>
      <button className="pill" aria-live="polite" onClick={onCopy ?? onReview}>
        {onCopy ? 'Copy ' + count : t('Review')}
      </button>
    </div>
  )
}
