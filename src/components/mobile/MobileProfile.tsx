import { useState } from 'react'
import {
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
import { ExportDetails } from './ExportDetails'
import { PageHeader, CardBadge, WalletCard, SelectionBar, IconButton } from './WalletUI'
import { useReveal } from './useReveal'
import { displayValue, searchCards, detailCount, hasDetail } from './walletDisplay'
import type { Wallet, WalletField } from './mobileData'

interface Props {
  cards: Wallet[]
  compact: boolean
  autoHide: boolean
  profileName: string
  onBack: () => void
  onOpen: (card: Wallet, child?: Wallet, field?: WalletField) => void
  selectedFields: string[]
  selectedCount: number
  onToggle: (field: WalletField) => void
  onCopy: () => void
  onClear: () => void
}

export function MobileProfile({
  cards,
  compact,
  autoHide,
  profileName,
  onBack,
  onOpen,
  selectedFields,
  selectedCount,
  onToggle,
  onCopy,
  onClear,
}: Props) {
  const [revealed, toggle] = useReveal(autoHide)
  const [exporting, setExporting] = useState(false)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string[]>([])
  const [favourites, setFavourites] = useState(false)
  const starred = cards
    .map((card) => ({
      ...card,
      fields: card.fields.filter((f) => f.favourite),
      subcards: card.subcards
        ?.map((child) => ({ ...child, fields: child.fields.filter((f) => f.favourite) }))
        .filter((child) => child.fields.length),
    }))
    .filter((card) => card.fields.length || card.subcards?.length)
  const shown = favourites ? starred : cards
  const groups = searchCards(shown, query)
  const allOpen = groups.every(({ card }) => open.includes(card.id))
  const expand = () => setOpen(groups.map(({ card }) => card.id))
  return (
    <main className="mobile-content">
      <PageHeader
        title="All details"
        onBack={onBack}
        action={
          <IconButton label="Save as PDF" onClick={() => setExporting(true)}>
            <FileDown size={18} />
          </IconButton>
        }
      />
      <label className="search-box-wallet tw:flex tw:items-center tw:gap-2">
        <Search size={18} />
        <input
          aria-label="Filter details"
          type="search"
          placeholder="Find a card or detail"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(e.target.value || favourites ? shown.map((card) => card.id) : [])
          }}
        />
      </label>
      <button
        className="text-action tw:mt-2"
        aria-pressed={favourites}
        onClick={() => {
          setFavourites(!favourites)
          setOpen(favourites ? [] : starred.map((card) => card.id))
        }}
      >
        <Star size={16} fill={favourites ? 'currentColor' : 'none'} />
        {favourites ? 'Show all details' : 'Favourites'}
      </button>
      <div className="detail-filters tw:flex tw:items-center tw:justify-between tw:gap-1 tw:my-3">
        <button
          className="soft-button"
          onClick={() => {
            if (!revealed) expand()
            toggle()
          }}
        >
          {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          {revealed ? 'Hide' : 'Show'} sensitive details
        </button>
        {!!groups.length && (
          <button className="text-action" onClick={() => (allOpen ? setOpen([]) : expand())}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        )}
      </div>
      {groups.map(({ card, sections }) => {
        const expanded = open.includes(card.id)
        const count = sections.reduce((total, s) => total + s.fields.filter(hasDetail).length, 0)
        return (
          <section
            key={card.id}
            className={compact ? 'wallet-panel profile-group tw:mb-3' : 'profile-group tw:mb-4'}
          >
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
                  {compact ? card.title : 'Details'}
                  {card.archived ? ' · Archived' : ''}
                </strong>
                <small>{detailCount(count)}</small>
                <ChevronDown size={17} className={expanded ? 'tw:rotate-180' : ''} />
              </span>
            </button>
            {expanded && (
              <div className={compact ? '' : 'wallet-panel'}>
                {sections.map(({ card: child, fields }) => (
                  <div key={child.id}>
                    {card !== child && (
                      <button className="text-action" onClick={() => onOpen(card, child)}>
                        <Layers size={16} />
                        {child.title}
                      </button>
                    )}
                    {fields.map((field) => (
                      <div key={field.id}>
                        <button
                          className="profile-field tw:w-full tw:text-left"
                          aria-pressed={selectedFields.includes(field.id)}
                          onClick={() =>
                            field.value ? onToggle(field) : onOpen(card, child, field)
                          }
                        >
                          <span>{field.label}</span>
                          <strong>
                            {field.value ? displayValue(field, revealed) : 'Open detail'}
                          </strong>
                        </button>
                        {!!field.attachments?.length && (
                          <button
                            className="text-action"
                            onClick={() => onOpen(card, child, field)}
                          >
                            <Paperclip size={15} />
                            {field.attachments.length} attached
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                <button className="text-action" onClick={() => onOpen(card)}>
                  Open card <ArrowUpRight size={15} />
                </button>
              </div>
            )}
          </section>
        )
      })}
      {!groups.length && (
        <p>
          {favourites && !starred.length
            ? 'Open a card and use the menu beside a detail to add it to favourites.'
            : 'No matching details.'}
        </p>
      )}
      {!!selectedCount && <SelectionBar count={selectedCount} onCopy={onCopy} onClear={onClear} />}
      {exporting && (
        <ExportDetails
          cards={shown}
          title={profileName || 'All details'}
          picked={selectedFields}
          query={query}
          onClose={() => setExporting(false)}
        />
      )}
    </main>
  )
}
