import { ArrowRight, MoreHorizontal } from 'lucide-react'
import { categories } from '../data/dashboard'

interface CategoriesPanelProps {
  onSelectCategory: (label: string) => void
  onMore: () => void
}

export function CategoriesPanel({ onSelectCategory, onMore }: CategoriesPanelProps) {
  return (
    <section className="panel categories-panel">
      <div className="panel-heading"><div><h2>Your categories</h2><p>A little order goes a long way.</p></div><button className="icon-button subtle" aria-label="More category options" onClick={onMore}><MoreHorizontal size={19} /></button></div>
      <div className="category-grid">
        {categories.map(({ label, icon: Icon, color, count }) => (
          <button className="category-card" key={label} onClick={() => onSelectCategory(label)}>
            <span className={`category-icon ${color}`}><Icon size={19} /></span><strong>{label}</strong><small>{count} items</small><ArrowRight size={14} className="category-arrow" />
          </button>
        ))}
      </div>
    </section>
  )
}