import { templateLabel } from '../i18n/templateLabel'
import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import {
  Check,
  Star,
  ArrowUpRight,
  ChevronDown,
  Eye,
  EyeOff,
  FileDown,
  Layers,
  Paperclip,
  Search,
} from 'lucide-react'
import { DetailRows } from './DetailRows'
import { ExportDetails } from './ExportDetails'
import { PageHeader, CardBadge, WalletCard, SelectionBar, IconButton } from './WalletUI'
import { useReveal } from './useReveal'
import { valueDirection, displayValue, searchCards, detailCount, hasDetail } from './walletDisplay'
import type { Wallet, WalletField } from './mobileData'

export type ProfileFilters = {
  query: string
  open: string[]
  favourites: boolean
}

interface Props {
  filters?: ProfileFilters
  onFilters?: (filters: ProfileFilters) => void
  cards: Wallet[]
  overview?: Wallet | null
  compact: boolean
  autoHide: boolean
  profileName: string
  onBack: () => void
  onOpen: (card: Wallet, child?: Wallet, field?: WalletField) => void
  selectedFields: string[]
  selectedCount: number
  onToggle: (field: WalletField) => void
  copiedFields: string[]
  onReview: () => void
  onCopy?: () => void
  onClear: () => void
}

export function MobileProfile({
  filters,
  onFilters,
  cards,
  overview,
  compact,
  autoHide,
  profileName,
  onBack,
  onOpen,
  selectedFields,
  selectedCount,
  onToggle,
  copiedFields,
  onReview,
  onCopy,
  onClear,
}: Props) {
  const { t, preferences } = useLanguage()
  const [revealed, toggle] = useReveal(autoHide)
  const [exporting, setExporting] = useState(false)
  const [local, setLocal] = useState<ProfileFilters>({
    query: '',
    open: [],
    favourites: false,
  })
  const { query, open, favourites } = filters ?? local
  const update = onFilters ?? setLocal
  const setOpen = (open: string[]) => update({ query, open, favourites })
  const starred = cards
    .map((card) => ({
      ...card,
      fields: card.fields.filter((f) => f.favourite),
      subcards: card.subcards
        ?.map((child) => ({
          ...child,
          fields: child.fields.filter((f) => f.favourite),
        }))
        .filter((child) => child.fields.length),
    }))
    .filter((card) => card.fields.length || card.subcards?.length)
  const shown = favourites ? starred : cards
  const groups = searchCards(shown, query)
  const selectionVisible = groups.some(
    ({ card, sections }) =>
      (overview || open.includes(card.id)) &&
      sections.some(
        ({ fields }) =>
          fields.filter((field) => field.value.trim() && selectedFields.includes(field.id))
            .length === selectedCount,
      ),
  )
  const allOpen = groups.every(({ card }) => open.includes(card.id))
  const expand = () => setOpen(groups.map(({ card }) => card.id))
  return (
    <main className="mobile-content">
      <PageHeader
        title={overview ? overview.title + ' · ' + t('Overview') : t('All details')}
        onBack={onBack}
        action={
          <IconButton label={t('Save as PDF')} onClick={() => setExporting(true)}>
            <FileDown size={18} />
          </IconButton>
        }
      />
      <div className="profile-search">
        <label className="search-box-wallet tw:flex tw:items-center tw:gap-2">
          <Search size={18} />
          <input
            maxLength={limits.search}
            aria-label={t('Filter details')}
            type="search"
            placeholder={t('Find a card or detail')}
            value={query}
            onChange={(e) => {
              update({
                query: e.target.value,
                favourites,
                open: e.target.value || favourites ? shown.map((card) => card.id) : [],
              })
            }}
          />
        </label>
        <button
          className="text-action tw:mt-2"
          aria-pressed={favourites}
          onClick={() => {
            update({
              query,
              favourites: !favourites,
              open: favourites ? [] : starred.map((card) => card.id),
            })
          }}
        >
          <Star size={16} fill={favourites ? 'currentColor' : 'none'} />
          {favourites ? t('Show all details') : t('Favourites')}
        </button>
      </div>
      <div className="detail-filters tw:flex tw:items-center tw:justify-between tw:gap-1 tw:my-3">
        <button
          className="soft-button"
          onClick={() => {
            if (!revealed) expand()
            toggle()
          }}
        >
          {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          {revealed ? t('Hide sensitive details') : t('Show sensitive details')}
        </button>
        {!overview && !!groups.length && (
          <button className="text-action" onClick={() => (allOpen ? setOpen([]) : expand())}>
            {allOpen ? t('Collapse all') : t('Expand all')}
          </button>
        )}
      </div>
      {groups.some(({ card }) => overview || open.includes(card.id)) && (
        <p className="muted tw:mb-3">
          {selectedCount
            ? selectedCount + ' ' + t('selected')
            : t('Tap a saved answer to select it for copying.')}
        </p>
      )}
      {groups.map(({ card, sections }) => {
        const expanded = Boolean(overview) || open.includes(card.id)
        const count = sections.reduce((total, s) => total + s.fields.filter(hasDetail).length, 0)
        return (
          <section
            key={card.id}
            className={
              overview
                ? 'profile-group card-overview'
                : compact
                  ? 'wallet-panel profile-group tw:mb-3'
                  : 'profile-group tw:mb-4'
            }
          >
            {!overview && (
              <button
                aria-expanded={expanded}
                className="tw:block tw:w-full"
                onClick={() =>
                  setOpen(expanded ? open.filter((id) => id !== card.id) : [...open, card.id])
                }
              >
                {!compact && <WalletCard card={card} />}
                <span className="group-heading tw:flex tw:items-center tw:gap-2">
                  {compact && <CardBadge card={card} />}
                  <strong className="tw:flex-1 tw:text-left">
                    {compact ? card.title : t('Details')}
                    {card.archived ? t(' · Archived') : ''}
                  </strong>
                  <small>{detailCount(count)}</small>
                  <ChevronDown size={17} className={expanded ? 'tw:rotate-180' : ''} />
                </span>
              </button>
            )}
            {expanded && (
              <div className={compact || overview ? '' : 'wallet-panel'}>
                {sections.map(({ card: child, fields }) => (
                  <div key={child.id} className={overview ? 'wallet-panel tw:mb-3' : undefined}>
                    {(overview || card !== child) && (
                      <button className="text-action" onClick={() => onOpen(card, child)}>
                        <Layers size={16} />
                        {child.title}
                        {overview && <ArrowUpRight className="tw:ml-auto" size={16} />}
                      </button>
                    )}
                    {overview && !fields.some(hasDetail) && (
                      <p className="muted tw:pb-3">{t('No saved details yet')}</p>
                    )}
                    <DetailRows fields={overview ? fields.filter(hasDetail) : fields}>
                      {(field) => (
                        <>
                          <button
                            className="profile-field detail-answer tw:w-full tw:text-left"
                            data-selected={selectedFields.includes(field.id)}
                            data-copied={copiedFields.includes(field.id)}
                            aria-pressed={selectedFields.includes(field.id)}
                            onClick={() =>
                              field.value ? onToggle(field) : onOpen(card, child, field)
                            }
                          >
                            <span>
                              {(selectedFields.includes(field.id) ||
                                copiedFields.includes(field.id)) && (
                                <Check size={14} className="tw:inline tw:mr-1" aria-hidden="true" />
                              )}
                              {field.listItem
                                ? field.listItem.checked
                                  ? t('Checked')
                                  : t('To do')
                                : templateLabel(child, field.label, preferences.app)}
                            </span>
                            <strong dir={field.value ? valueDirection(field.type) : undefined}>
                              {field.value ? displayValue(field, revealed) : t('Open detail')}
                            </strong>
                          </button>
                          {!!field.attachments?.length && (
                            <button
                              className="text-action"
                              onClick={() => onOpen(card, child, field)}
                            >
                              <Paperclip size={15} />
                              {field.attachments.length} {t('attached')}
                            </button>
                          )}
                        </>
                      )}
                    </DetailRows>
                  </div>
                ))}
                {!overview && (
                  <button className="text-action" onClick={() => onOpen(card)}>
                    {t('Open card')} <ArrowUpRight size={15} />
                  </button>
                )}
              </div>
            )}
          </section>
        )
      })}
      {!groups.length && (
        <p>
          {favourites && !starred.length
            ? t('Open a card and use the menu beside a detail to add it to favourites.')
            : t('No matching details.')}
        </p>
      )}
      {!!selectedCount && (
        <SelectionBar
          count={selectedCount}
          onReview={onReview}
          onCopy={selectionVisible ? onCopy : undefined}
          onClear={onClear}
        />
      )}
      {exporting && (
        <ExportDetails
          cards={shown}
          title={overview?.title || profileName || 'All details'}
          picked={selectedFields}
          query={query}
          onClose={() => setExporting(false)}
        />
      )}
    </main>
  )
}
