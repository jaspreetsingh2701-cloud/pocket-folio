import { useMemo, useState } from 'react'
import { ArrowLeft, BriefcaseBusiness, CreditCard, Eye, EyeOff, FileText, Folder, IdCard, Plus, Search, SlidersHorizontal, UserRound } from 'lucide-react'
import type { Wallet } from './mobile/mobileData'
import type { InformationCategory, InformationItem } from '../types/information'
import type { LucideIcon } from 'lucide-react'
import { InformationCard } from './InformationCard'

const filters: Array<'All' | InformationCategory> = ['All', 'Personal', 'Finance', 'Work', 'Identity', 'Documents']

interface InformationPageProps {
  search: string
  activeCategory?: string
  onNotify: (message: string) => void
  cards: Wallet[]
  profileName: string
}

function categoryFor(wallet: Wallet): InformationCategory {
  if (wallet.id === 'id') return 'Identity'
  if (wallet.id === 'pay' || wallet.id === 'pf') return 'Finance'
  if (wallet.id === 'work') return 'Work'
  return 'Personal'
}

function iconFor(category: InformationCategory): LucideIcon {
  if (category === 'Identity') return IdCard
  if (category === 'Finance') return CreditCard
  if (category === 'Work') return BriefcaseBusiness
  if (category === 'Documents') return FileText
  if (category === 'Personal') return UserRound
  return Folder
}

function toInformationItems(cards: Wallet[]): InformationItem[] {
  return cards.flatMap((wallet) => [wallet, ...(wallet.subcards ?? [])].map((entry) => {
    const category = categoryFor(wallet)
    const tone: InformationItem['tone'] = category === 'Finance' ? 'mint' : category === 'Work' ? 'peach' : category === 'Identity' ? 'blue' : 'lavender'
    return {
      id: entry.id,
      title: entry.title,
      description: `${entry.fields.length} saved fields in your encrypted vault`,
      category,
      updatedAt: 'in vault',
      icon: iconFor(category),
      tone,
      fields: entry.fields.length,
    } satisfies InformationItem
  }))
}

export function InformationPage({ search, activeCategory, onNotify, cards, profileName }: InformationPageProps) {
  const [filter, setFilter] = useState<'All' | InformationCategory>(
    filters.includes(activeCategory as InformationCategory) ? activeCategory as InformationCategory : 'All',
  )
  const [localSearch, setLocalSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [revealedFields, setRevealedFields] = useState<string[]>([])

  const items = useMemo(() => toInformationItems(cards), [cards])
  const visibleItems = useMemo(() => {
    const query = `${search} ${localSearch}`.trim().toLowerCase()
    return items.filter((item) => {
      const matchesCategory = filter === 'All' || item.category === filter
      const matchesQuery = !query || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })
  }, [filter, localSearch, search, items])

  const selectedItem = items.find((item) => item.id === selectedId)
  const selectedWallet = cards.flatMap((wallet) => [wallet, ...(wallet.subcards ?? [])]).find((wallet) => wallet.id === selectedId)

  const openItem = (item: InformationItem) => {
    setSelectedId(item.id)
    setRevealedFields([])
  }

  const toggleReveal = (fieldId: string) => {
    setRevealedFields((current) => current.includes(fieldId)
      ? current.filter((id) => id !== fieldId)
      : [...current, fieldId])
  }

  return (
    <div className="page-content information-page">
      <div className="information-heading">
        <div><span className="eyebrow">YOUR LIBRARY</span><h1>{selectedItem ? selectedItem.title : filter === 'All' ? 'All information' : filter}</h1><p>{selectedItem ? 'Details loaded from your encrypted vault.' : profileName ? `Your information, ${profileName}.` : 'Keep the details that matter organised in one place.'}</p></div>
        {!selectedItem && <button className="primary-button" onClick={() => onNotify('To add or edit a card, use the existing card editor in the mobile experience. Desktop editing is the next milestone.')}><Plus size={16} /> Add information</button>}
      </div>

      {selectedItem && selectedWallet ? (
        <section className="panel information-detail">
          <div className="information-detail-heading">
            <button className="text-button" onClick={() => setSelectedId(null)}><ArrowLeft size={14} /> Back to library</button>
            <span>{selectedWallet.fields.length} saved fields</span>
          </div>
          {selectedWallet.fields.length ? <div className="information-field-list">
            {selectedWallet.fields.map((field) => {
              const revealed = revealedFields.includes(field.id)
              const masked = field.sensitive && !revealed
              return <div className="information-field" key={field.id}>
                <span>{field.label}</span>
                <strong>{masked ? '••••••••' : field.value || '—'}</strong>
                {field.sensitive && <button type="button" aria-label={revealed ? `Hide ${field.label}` : `Reveal ${field.label}`} onClick={() => toggleReveal(field.id)}>{revealed ? <EyeOff size={15} /> : <Eye size={15} />}</button>}
              </div>
            })}
          </div> : <div className="information-empty"><Folder size={22} /><strong>No fields yet</strong><span>This card is saved in your vault but does not contain any fields.</span></div>}
        </section>
      ) : (
        <>
          <section className="information-toolbar" aria-label="Filter information">
            <div className="information-filters" role="group" aria-label="Category filter">
              {filters.map((value) => <button key={value} className={filter === value ? 'filter-chip selected' : 'filter-chip'} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}
            </div>
            <label className="library-search"><Search size={15} /><input aria-label="Search information" placeholder="Search this library..." value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} /></label>
          </section>
          <div className="information-results"><span>{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span><span><SlidersHorizontal size={13} /> Encrypted vault</span></div>
          {visibleItems.length > 0
            ? <div className="information-grid">{visibleItems.map((item) => <InformationCard key={item.id} item={item} onOpen={openItem} />)}</div>
            : <div className="panel information-empty"><Search size={22} /><strong>{items.length ? 'No matching information' : 'Your vault is empty'}</strong><span>{items.length ? 'Try another search or choose a different category.' : 'Information you save in your vault will appear here.'}</span>{items.length > 0 && <button className="text-button" onClick={() => { setFilter('All'); setLocalSearch('') }}>Clear filters</button>}</div>}
          <p className="sample-data-note">This page reads your existing encrypted vault data. Sensitive fields are hidden until you reveal them.</p>
        </>
      )}
    </div>
  )
}
