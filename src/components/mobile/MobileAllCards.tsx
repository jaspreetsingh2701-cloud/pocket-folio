import { ArrowUpRight, Plus } from 'lucide-react'
import type { Wallet } from './mobileData'

interface Props { cards: Wallet[]; onOpen: (wallet: Wallet) => void; onAdd: () => void }

export function MobileAllCards({ cards, onOpen, onAdd }: Props) {
  return (
    <main className="mobile-content all-cards-screen">
      <div className="simple-page-heading"><div><span>YOUR POCKET</span><h1>All cards</h1></div><button onClick={onAdd}><Plus size={16} /> Add card</button></div>
      <div className="all-cards-list">{cards.map((card) => <button key={card.id} className={`all-card-row wallet-${card.tone}`} onClick={() => onOpen(card)}>
        <span><strong>{card.title}</strong><small>{card.fields.length} {card.fields.length === 1 ? 'value' : 'values'}</small></span><ArrowUpRight size={17} />
      </button>)}</div>
    </main>
  )
}
