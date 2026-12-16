import { ArrowRight } from 'lucide-react'
import type { RecentItem } from '../types/dashboard'

interface RecentItemsPanelProps {
  items: RecentItem[]
  search: string
  showAll: boolean
  onViewAll: () => void
  onOpenItem: (title: string) => void
}

export function RecentItemsPanel({ items, search, showAll, onViewAll, onOpenItem }: RecentItemsPanelProps) {
  const visibleItems = showAll ? items : items.slice(0, 4)

  return (
    <section className="panel recent-panel">
      <div className="panel-heading"><div><h2>Recently accessed</h2><p>Pick up right where you left off.</p></div><button className="text-button" onClick={onViewAll}>View all <ArrowRight size={15} /></button></div>
      <div className="recent-list">
        {visibleItems.map(({ title, subtitle, icon: Icon, tone, tag }) => (
          <button className="recent-row" key={title} onClick={() => onOpenItem(title)}>
            <span className={`recent-icon ${tone}`}><Icon size={18} /></span>
            <span className="recent-copy"><strong>{title}</strong><small>{subtitle}</small></span>
            <span className="item-tag">{tag}</span><ArrowRight size={16} className="row-arrow" />
          </button>
        ))}
        {items.length === 0 && <div className="no-results">No saved information matches “{search}”.</div>}
      </div>
    </section>
  )
}