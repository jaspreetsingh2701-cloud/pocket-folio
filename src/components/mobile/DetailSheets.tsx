import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'
import { CardBadge } from './WalletUI'
import { WalletSheet } from './WalletSheet'
import { FieldValue } from './FieldValue'
import { validateDetail } from './timeline'
import { validateValue } from './validateValue'
import { hasDetail, visibleFields } from './walletDisplay'

export function RenameRelated({
  card,
  onClose,
  onRename,
}: {
  card: Wallet
  onClose: () => void
  onRename: (name: string) => void
}) {
  const { t } = useLanguage()
  const [name, setName] = useState(card.title)
  return (
    <WalletSheet title={t('Rename linked card')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) onRename(name.trim())
        }}
      >
        <label className="form-label">
          {t('Linked card name')}{' '}
          <input
            value={name}
            maxLength={limits.card}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button className="primary-action tw:mt-4" disabled={!name.trim()}>
          {t('Save changes')}
        </button>
      </form>
    </WalletSheet>
  )
}

export function TransferDetail({
  field,
  cards,
  onTransfer,
  onClose,
}: {
  field: WalletField
  cards: Wallet[]
  onTransfer: (target: Wallet) => void
  onClose: () => void
}) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const destinations = cards.filter((card) =>
    card.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <WalletSheet title={t('Move to another card')} onClose={onClose}>
      <p className="muted tw:mb-3">
        {t('Move “')}
        {field.label}
        {t('” with its files. Favourites and saved sets stay linked.')}
      </p>
      {cards.length > 5 && (
        <input
          type="search"
          aria-label={t('Find destination')}
          placeholder={t('Find a card')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      <div className="wallet-panel action-list tw:mt-3">
        {destinations.map((card) => {
          const duplicate = card.fields.some(
            (f) => f.id === field.id || f.label.toLowerCase() === field.label.toLowerCase(),
          )
          return (
            <button key={card.id} disabled={duplicate} onClick={() => onTransfer(card)}>
              <CardBadge card={card} />
              <span>
                {card.title}
                {duplicate && <small className="tw:block">{t('Already has this detail')}</small>}
              </span>
              <ChevronRight size={16} className="tw:ml-auto" />
            </button>
          )
        })}
      </div>
      {!destinations.length && <p className="muted tw:mt-3">{t('No matching cards.')}</p>}
    </WalletSheet>
  )
}

interface GuideProps {
  card: Wallet
  onClose: () => void
  onSave: (field: WalletField) => void
  onCheckTimeline: (field: WalletField) => string | undefined
}

export function FillGuide({ card, onClose, onSave, onCheckTimeline }: GuideProps) {
  const { t } = useLanguage()
  const [skipped, setSkipped] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const remaining = visibleFields(card.fields).filter(
    (field) => !hasDetail(field) && !skipped.includes(field.id),
  )
  const field = remaining[0]
  if (!field)
    return (
      <WalletSheet title={t('Details saved')} onClose={onClose}>
        <p className="muted tw:mb-4">
          {skipped.length
            ? t('You can return to the skipped details at any time.')
            : t('All visible details are filled in.')}
        </p>
        <button className="primary-action" onClick={onClose}>
          {t('Done')}
        </button>
      </WalletSheet>
    )
  const value = draft.trim()
  const next = { ...field, value }
  const hint = value && onCheckTimeline(next)
  function advance() {
    setError('')
    setDraft('')
  }
  return (
    <WalletSheet title={t('Fill in details')} onClose={onClose}>
      <form
        key={field.id}
        className="tw:grid tw:gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!value) return
          const problem =
            validateValue(value, field.type, field.options) || validateDetail(card.fields, next)
          if (problem) return setError(problem)
          onSave(next)
          advance()
        }}
      >
        <small>
          {card.title} · {remaining.length} {t('remaining')}
        </small>
        <FieldValue
          autoFocus
          label={field.label}
          value={draft}
          setValue={setDraft}
          type={field.type}
          options={field.options}
          sensitive={field.sensitive}
        />
        {error ? <p role="alert">{error}</p> : hint && <small>{hint}</small>}
        <button className="primary-action" disabled={!value}>
          {remaining.length > 1 ? t('Save and next') : t('Save')}
        </button>
        <div className="tw:flex tw:justify-between">
          <button
            type="button"
            className="text-action"
            onClick={() => {
              setSkipped([...skipped, field.id])
              advance()
            }}
          >
            {t('Skip for now')}
          </button>
          <button type="button" className="text-action" onClick={onClose}>
            {t('Finish later')}
          </button>
        </div>
      </form>
    </WalletSheet>
  )
}
