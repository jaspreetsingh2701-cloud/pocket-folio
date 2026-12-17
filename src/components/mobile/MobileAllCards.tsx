import { useState } from 'react'
import type { TouchEvent } from 'react'
import { ArrowUpRight, GripVertical, Plus } from 'lucide-react'
import type { Wallet } from './mobileData'

interface Props { cards: Wallet[]; onOpen: (wallet: Wallet) => void; onAdd: () => void; onReorder: (cards: Wallet[]) => void }

export function MobileAllCards({ cards, onOpen, onAdd, onReorder }: Props) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const builtInIds = ['id', 'pay', 'pf', 'work']
  const reorder = (targetId: string) => {
    if (!draggedId) return
    if (draggedId === targetId) { setDraggedId(null); return }
    const fixed = builtInIds.map((id) => cards.find((card) => card.id === id)).filter((card): card is Wallet => Boolean(card))
    const custom = cards.filter((card) => !builtInIds.includes(card.id))
    const from = custom.findIndex((card) => card.id === draggedId)
    const to = custom.findIndex((card) => card.id === targetId)
    if (from < 0 || to < 0) { setDraggedId(null); return }
    const [moved] = custom.splice(from, 1)
    custom.splice(to, 0, moved)
    onReorder([...fixed, ...custom])
    setDraggedId(null)
  }
  const moveByKeyboard = (cardId: string, direction: -1 | 1) => {
    const fixed = cards.filter((card) => builtInIds.includes(card.id))
    const custom = cards.filter((card) => !builtInIds.includes(card.id))
    const from = custom.findIndex((card) => card.id === cardId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= custom.length) return
    const [moved] = custom.splice(from, 1)
    custom.splice(to, 0, moved)
    onReorder([...fixed, ...custom])
  }
  const finishTouchDrag = (event: TouchEvent<HTMLSpanElement>) => {
    const touch = event.changedTouches[0]
    const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest<HTMLElement>('[data-card-id]')
    const targetId = target?.dataset.cardId
    if (targetId) reorder(targetId)
    else setDraggedId(null)
  }

  return (
    <main className="mobile-content all-cards-screen">
      <div className="simple-page-heading"><div><span>YOUR POCKET</span><h1>All cards</h1></div><button onClick={onAdd}><Plus size={16} /> Add card</button></div>
      <p className="all-cards-hint">Drag custom cards to change their order. Built-in cards stay fixed.</p>
      <div className="all-cards-list">
        {cards.map((card) => {
          const fixed = builtInIds.includes(card.id)
          return (
            <div key={card.id} data-card-id={card.id} className={`all-card-row-wrap${draggedId === card.id ? ' is-dragging' : ''}`} draggable={!fixed} onDragStart={() => setDraggedId(card.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorder(card.id)} onDragEnd={() => setDraggedId(null)}>
              <button className={`all-card-row wallet-${card.tone}`} onClick={() => onOpen(card)}>
                <span><strong>{card.title}</strong><small>{card.subcards?.length ?? card.fields.length} {card.subcards?.length ? 'subcards' : card.fields.length === 1 ? 'value' : 'values'}</small></span>
                <ArrowUpRight size={17} />
              </button>
              {!fixed && <span className="card-drag-handle" role="button" tabIndex={0} aria-label={`Drag to reorder ${card.title}`} onTouchStart={() => setDraggedId(card.id)} onTouchEnd={finishTouchDrag} onKeyDown={(event) => {
                if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                  event.preventDefault()
                  moveByKeyboard(card.id, event.key === 'ArrowUp' ? -1 : 1)
                }
              }}><GripVertical size={17} /></span>}
            </div>
          )
        })}
      </div>
    </main>
  )
}
