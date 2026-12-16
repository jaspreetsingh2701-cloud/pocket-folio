import { useState } from 'react'
import { ArrowDown, ArrowUpRight, GripVertical, Plus } from 'lucide-react'
import type { Wallet } from './mobileData'

interface Props { cards: Wallet[]; onOpen: (wallet: Wallet) => void; onAdd: () => void; onReorder: (cards: Wallet[]) => void }

export function MobileAllCards({ cards, onOpen, onAdd, onReorder }: Props) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const reorder = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return
    const builtInIds = ['id', 'pay', 'pf', 'work']
    const fixed = builtInIds.map((id) => cards.find((card) => card.id === id)).filter((card): card is Wallet => Boolean(card))
    const custom = cards.filter((card) => !builtInIds.includes(card.id))
    const from = custom.findIndex((card) => card.id === draggedId)
    const to = custom.findIndex((card) => card.id === targetId)
    if (from < 0 || to < 0) return
    const [moved] = custom.splice(from, 1)
    custom.splice(to, 0, moved)
    onReorder([...fixed, ...custom])
    setDraggedId(null)
  }
  return (
    <main className="mobile-content all-cards-screen">
      <div className="simple-page-heading"><div><span>YOUR POCKET</span><h1>All cards</h1></div><button onClick={onAdd}><Plus size={16} /> Add card</button></div>
      <p className="all-cards-hint">Drag custom cards to change their order. Built-in cards stay fixed.</p><div className="all-cards-list">{cards.map((card, index) => { const fixed = ['id', 'pay', 'pf', 'work'].includes(card.id); return <div key={card.id} className={`all-card-row-wrap${draggedId === card.id ? ' is-dragging' : ''}`} draggable={!fixed} onDragStart={() => setDraggedId(card.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorder(card.id)} onDragEnd={() => setDraggedId(null)}><button className={`all-card-row wallet-${card.tone}`} onClick={() => onOpen(card)}><span><strong>{card.title}</strong><small>{card.subcards?.length ?? card.fields.length} {card.subcards?.length ? 'subcards' : card.fields.length === 1 ? 'value' : 'values'}</small></span><ArrowUpRight size={17} /></button>{!fixed && <span className="card-drag-handle" aria-label={`Drag to reorder ${card.title}`}><GripVertical size={17} /></span>}</div>})}</div>
    </main>
  )
}
