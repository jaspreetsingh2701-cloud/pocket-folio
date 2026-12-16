import { useMemo, useState } from 'react'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { informationItems } from '../data/information'
import type { InformationCategory, InformationItem } from '../types/information'
import { InformationCard } from './InformationCard'

const filters: Array<'All' | InformationCategory> = ['All', 'Personal', 'Finance', 'Work', 'Identity', 'Documents']

interface InformationPageProps {
  search: string
  activeCategory?: string
  onNotify: (message: string) => void
}

export function InformationPage({ search, activeCategory, onNotify }: InformationPageProps) {
  const [filter, setFilter] = useState<'All' | InformationCategory>(
    filters.includes(activeCategory as InformationCategory) ? activeCategory as InformationCategory : 'All',
  )
  const [localSearch, setLocalSearch] = useState('')

  const visibleItems = useMemo(() => {
    const query = `${search} ${localSearch}`.trim().toLowerCase()
    return informationItems.filter((item) => {
      const matchesCategory = filter === 'All' || item.category === filter
      const matchesQuery = !query || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })
  }, [filter, localSearch, search])

  const openItem = (item: InformationItem) => onNotify(`${item.title}: detail view is planned for the next milestone.`)

  return (
    <div className="page-content information-page">
      <div className="information-heading">
        <div><span className="eyebrow">YOUR LIBRARY</span><h1>{filter === 'All' ? 'All information' : filter}</h1><p>Keep the details that matter organised in one place.</p></div>
        <button className="primary-button" onClick={() => onNotify('Create and edit forms are coming in the next milestone.')}><Plus size={16} /> Add information</button>
      </div>
      <section className="information-toolbar" aria-label="Filter information">
        <div className="information-filters" role="group" aria-label="Category filter">
          {filters.map((value) => <button key={value} className={filter === value ? 'filter-chip selected' : 'filter-chip'} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}
        </div>
        <label className="library-search"><Search size={15} /><input aria-label="Search information" placeholder="Search this library..." value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} /></label>
      </section>
      <div className="information-results"><span>{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span><span><SlidersHorizontal size={13} /> Sample content</span></div>
      {visibleItems.length > 0
        ? <div className="information-grid">{visibleItems.map((item) => <InformationCard key={item.id} item={item} onOpen={openItem} />)}</div>
        : <div className="panel information-empty"><Search size={22} /><strong>No matching information</strong><span>Try another search or choose a different category.</span><button className="text-button" onClick={() => { setFilter('All'); setLocalSearch('') }}>Clear filters</button></div>}
      <p className="sample-data-note">This is a UI prototype populated with fictional sample data. Nothing is saved to a vault yet.</p>
    </div>
  )
}
