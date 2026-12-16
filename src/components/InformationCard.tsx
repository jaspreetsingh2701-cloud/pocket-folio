import { ArrowUpRight } from 'lucide-react'
import type { InformationItem } from '../types/information'

interface InformationCardProps {
  item: InformationItem
  onOpen: (item: InformationItem) => void
}

export function InformationCard({ item, onOpen }: InformationCardProps) {
  const Icon = item.icon

  return (
    <button className="information-card" onClick={() => onOpen(item)}>
      <div className="information-card-top">
        <span className={`information-icon ${item.tone}`}><Icon size={18} strokeWidth={1.8} /></span>
        <span className="information-category">{item.category}</span>
        <ArrowUpRight size={16} className="information-arrow" />
      </div>
      <strong>{item.title}</strong>
      <span className="information-description">{item.description}</span>
      <div className="information-meta"><span>{item.fields} fields</span><span>Updated {item.updatedAt}</span></div>
    </button>
  )
}
