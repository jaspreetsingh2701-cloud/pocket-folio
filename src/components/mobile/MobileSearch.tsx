import { useState } from 'react'
import { AttachmentViewer } from './AttachmentViewer'
import { WalletPicker } from './WalletPicker'
import { CornerDownRight, ChevronRight, FileText, Search } from 'lucide-react'
import { CardLink, PageHeader } from './WalletUI'
import type { Wallet, WalletField } from './mobileData'
import { activeCards, searchCards, matchesField } from './walletDisplay'

interface Props {
  cards: Wallet[]
  compact: boolean
  recentFiles: string[]
  recent: string[]
  query: string
  onQuery: (value: string) => void
  category: string
  onCategory: (value: string) => void
  onOpen: (card: Wallet, section?: Wallet, field?: WalletField) => void
  onClose: () => void
}
export function MobileSearch({
  cards,
  compact,
  recentFiles,
  recent,
  query,
  onQuery,
  category,
  onCategory,
  onOpen,
  onClose,
}: Props) {
  const active = activeCards(cards)
  const [preview, setPreview] = useState<string>()
  const files = active
    .flatMap((card) => [card, ...(card.subcards ?? [])])
    .flatMap((card) =>
      card.fields.flatMap((field) => (field.attachments ?? []).map((file) => ({ file, card }))),
    )
  const viewed = recentFiles.flatMap((id) => files.filter((entry) => entry.file.id === id))
  const current = viewed.find((entry) => entry.file.id === preview)
  const term = query.trim().toLowerCase()
  const categories = Array.from(new Set(active.map((c) => c.category ?? 'Personal')))
  const results = searchCards(
    active.filter((c) => category === 'All' || (c.category ?? 'Personal') === category),
    term,
  )
  const used = term ? [] : recent.flatMap((id) => results.filter((r) => r.card.id === id))
  const others = results.filter((item) => !used.includes(item))
  const renderGroup = (items: typeof results) => (
    <div className={compact ? 'wallet-panel' : 'tw:grid tw:gap-4'}>
      {items.map(({ card, sections }) => (
        <div key={card.id}>
          <CardLink card={card} compact={compact} onOpen={() => onOpen(card)} />
          {term &&
            sections.map(({ card: section, fields }) => {
              const hits = fields.filter((f) => matchesField(f, term))
              const child = section !== card
              if (!hits.length && !(child && section.title.toLowerCase().includes(term)))
                return null
              return (
                <div
                  className={compact ? 'action-list' : 'wallet-panel action-list tw:mt-2'}
                  key={section.id}
                >
                  {(hits.length ? hits : [undefined]).map((field) => (
                    <button
                      key={field?.id ?? section.id}
                      onClick={() => onOpen(card, section, field)}
                    >
                      <CornerDownRight size={15} />
                      <span className="tw:flex-1">
                        {child ? section.title + (field ? ' · ' : '') : ''}
                        {field?.listItem ? field.value : field?.label}
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              )
            })}
        </div>
      ))}
    </div>
  )
  return (
    <main className="mobile-content">
      <PageHeader title="Search vault" onBack={onClose} />
      <label className="search-box-wallet tw:flex tw:items-center tw:gap-2">
        <Search size={19} />
        <input
          type="search"
          aria-label="Search cards and details"
          placeholder="Search cards and details"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
      <div className="tw:flex tw:items-center tw:justify-between tw:my-3">
        <small role="status">
          {results.length} {term ? 'matching ' : ''}
          {results.length === 1 ? 'card' : 'cards'}
        </small>
        <WalletPicker
          variant="filter"
          label="Filter by category"
          value={category}
          onChange={onCategory}
          options={[
            { value: 'All', label: 'All categories' },
            ...categories
              .filter((name) => name !== 'All')
              .map((name) => ({ value: name, label: name })),
          ]}
        />
      </div>
      {!term && category === 'All' && !!viewed.length && (
        <section className="tw:mb-5">
          <h2 className="tw:mb-2">Recently viewed files</h2>
          <div className="wallet-panel action-list">
            {viewed.map(({ file, card }) => (
              <button key={file.id} onClick={() => setPreview(file.id)}>
                <FileText size={18} />
                <span className="tw:min-w-0 tw:truncate">
                  {file.name}
                  <small className="tw:block tw:font-normal">{card.title}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {current && (
        <AttachmentViewer
          file={current.file}
          index={0}
          count={1}
          onNavigate={() => {}}
          onClose={() => setPreview(undefined)}
        />
      )}
      {!!used.length && (
        <>
          <h2 className="tw:mb-2">Recently used</h2>
          {renderGroup(used)}
          {!!others.length && <h2 className="tw:mt-5 tw:mb-2">Other cards</h2>}
        </>
      )}
      {!!others.length && renderGroup(others)}
      {!results.length && <p>No matching cards or details.</p>}
    </main>
  )
}
