import { useState } from 'react'
import type { TouchEvent } from 'react'
import { Archive, ArrowDown, ArrowUp, ArrowUpRight, Copy, GripVertical, Plus, RotateCcw, Star } from 'lucide-react'
import type { Wallet } from './mobileData'

interface Props {
  cards: Wallet[]
  onOpen: (wallet: Wallet) => void
  onAdd: () => void
  onReorder: (cards: Wallet[]) => void
  onTogglePin: (wallet: Wallet) => void
  onDuplicate: (wallet: Wallet) => void
  onArchive: (wallet: Wallet) => void
  onRestore: (wallet: Wallet) => void
}

export function MobileAllCards({ cards, onOpen, onAdd, onReorder, onTogglePin, onDuplicate, onArchive, onRestore }: Props) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const active = cards.filter((card) => !card.archived)
  const archived = cards.filter((card) => card.archived)

  const reorder = (targetId: string) => {
    if (!draggedId || draggedId === targetId) { setDraggedId(null); return }
    const next = [...active]
    const from = next.findIndex((card) => card.id === draggedId)
    const to = next.findIndex((card) => card.id === targetId)
    if (from < 0 || to < 0) { setDraggedId(null); return }
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorder([...next, ...archived])
    setDraggedId(null)
  }

  const moveByKeyboard = (cardId: string, direction: -1 | 1) => {
    const next = [...active]
    const from = next.findIndex((card) => card.id === cardId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= next.length) return
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorder([...next, ...archived])
  }

  const finishTouchDrag = (event: TouchEvent<HTMLSpanElement>) => {
    const touch = event.changedTouches[0]
    if (!touch) { setDraggedId(null); return }
    const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest<HTMLElement>('[data-card-id]')
    const targetId = target?.dataset.cardId
    if (targetId) reorder(targetId)
    else setDraggedId(null)
  }

  const renderCard = (card: Wallet, isArchived = false) => (
    <div key={card.id} data-card-id={card.id} className={`all-card-row-wrap${draggedId === card.id ? ' is-dragging' : ''}`} draggable={!isArchived} onDragStart={() => !isArchived && setDraggedId(card.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => !isArchived && reorder(card.id)} onDragEnd={() => setDraggedId(null)}>
      <button className={`all-card-row wallet-${card.tone}`} onClick={() => !isArchived && onOpen(card)} disabled={isArchived}>
        <span><strong>{card.title}</strong><small>{card.category ?? 'Personal'} · {card.subcards?.length ?? card.fields.length} {card.subcards?.length ? 'subcards' : card.fields.length === 1 ? 'value' : 'values'}{card.updatedAt ? ` · Updated ${new Date(card.updatedAt).toLocaleDateString()}` : ''}</small></span>
        {!isArchived && <ArrowUpRight size={17} />}
        {isArchived && <small>Archived</small>}
      </button>
      {!isArchived ? <div className="all-card-tools">
        <span className="card-drag-handle" role="button" draggable tabIndex={0} aria-label={`Drag to reorder ${card.title}`} onDragStart={(event) => { event.stopPropagation(); setDraggedId(card.id) }} onTouchStart={() => setDraggedId(card.id)} onTouchEnd={finishTouchDrag} onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); moveByKeyboard(card.id, event.key === 'ArrowUp' ? -1 : 1) }
        }}><GripVertical size={17} /></span>
        <button type="button" aria-label={card.pinned ? `Unpin ${card.title}` : `Pin ${card.title}`} title={card.pinned ? 'Unpin card' : 'Pin card'} onClick={() => onTogglePin(card)}><Star size={15} fill={card.pinned ? 'currentColor' : 'none'} /></button>
        {!['id', 'pay', 'pf', 'work'].includes(card.id) && <><button type="button" aria-label={`Duplicate ${card.title}`} title="Duplicate card" onClick={() => onDuplicate(card)}><Copy size={14} /></button><button type="button" aria-label={`Archive ${card.title}`} title="Archive card" onClick={() => onArchive(card)}><Archive size={14} /></button></>}
        <span className="card-reorder-buttons"><button type="button" aria-label={`Move ${card.title} up`} onClick={() => moveByKeyboard(card.id, -1)}><ArrowUp size={13} /></button><button type="button" aria-label={`Move ${card.title} down`} onClick={() => moveByKeyboard(card.id, 1)}><ArrowDown size={13} /></button></span>
      </div> : <button className="card-restore-button" type="button" onClick={() => onRestore(card)}><RotateCcw size={14} /> Restore</button>}
    </div>
  )

  return (
    <main className="mobile-content all-cards-screen">
      <div className="simple-page-heading"><div><span>YOUR POCKET</span><h1>All cards</h1></div><button onClick={onAdd}><Plus size={16} /> Add card</button></div>
      <p className="all-cards-hint">Drag any card or use the arrow controls to change its position. Pin important cards for quick access.</p>
      <div className="all-cards-list">{active.map((card) => renderCard(card))}</div>
      {archived.length > 0 && <section className="archived-cards-section"><h2>Archived cards</h2><div className="all-cards-list">{archived.map((card) => renderCard(card, true))}</div></section>}
    </main>
  )
}
