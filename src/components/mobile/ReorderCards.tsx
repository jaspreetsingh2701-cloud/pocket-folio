import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CardBadge, PageHeader, IconButton } from './WalletUI'
import type { Wallet } from './mobileData'

interface GroupProps {
  cards: Wallet[]
  haptics: boolean
  onChange: (cards: Wallet[]) => void
}
interface Props extends Omit<GroupProps, 'onChange'> {
  onBack: () => void
  onDone: (cards: Wallet[]) => void
}

function SortableRow({
  card,
  move,
  last,
}: {
  card: Wallet
  move: (direction: number) => void
  last: boolean
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    index,
  } = useSortable({ id: card.id })
  return (
    <div
      ref={setNodeRef}
      className="sort-row"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.2 : 1,
      }}
    >
      <button
        className="sort-grip"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={'Move ' + card.title}
      >
        <GripVertical size={20} />
      </button>
      <CardBadge card={card} />
      <strong className="tw:flex-1 tw:truncate">{card.title}</strong>
      <IconButton
        label={'Move ' + card.title + ' up'}
        disabled={index === 0}
        onClick={() => move(-1)}
      >
        <ArrowUp size={16} />
      </IconButton>
      <IconButton label={'Move ' + card.title + ' down'} disabled={last} onClick={() => move(1)}>
        <ArrowDown size={16} />
      </IconButton>
    </div>
  )
}

function SortGroup({ cards, haptics, onChange }: GroupProps) {
  const [lifted, setLifted] = useState<Wallet>()
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= cards.length || from === to) return
    onChange(arrayMove(cards, from, to))
    if (haptics) navigator.vibrate?.(10)
  }
  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setLifted(cards.find((card) => card.id === active.id))}
      onDragCancel={() => setLifted(undefined)}
      onDragEnd={({ active, over }) => {
        setLifted(undefined)
        if (over)
          move(
            cards.findIndex((c) => c.id === active.id),
            cards.findIndex((c) => c.id === over.id),
          )
      }}
    >
      <SortableContext items={cards} strategy={verticalListSortingStrategy}>
        {cards.map((card, index) => (
          <SortableRow
            key={card.id}
            card={card}
            move={(direction) => move(index, index + direction)}
            last={index === cards.length - 1}
          />
        ))}
      </SortableContext>
      <DragOverlay>
        {lifted && (
          <div className="sort-row lifted">
            <GripVertical size={20} />
            <CardBadge card={lifted} />
            <strong className="tw:truncate">{lifted.title}</strong>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

export function ReorderCards({ cards, haptics, onBack, onDone }: Props) {
  const { t } = useLanguage()
  const [pinned, setPinned] = useState(() => cards.filter((card) => card.pinned))
  const [others, setOthers] = useState(() => cards.filter((card) => !card.pinned))
  return (
    <main className="mobile-content">
      <PageHeader
        title={t('Reorder cards')}
        onBack={onBack}
        action={
          <button className="soft-button" onClick={() => onDone([...pinned, ...others])}>
            {t('Done')}
          </button>
        }
      />
      <p className="muted">{t('Drag a handle or tap the arrows. Pinned cards stay at the top.')}</p>
      {pinned.length > 0 && (
        <>
          <h2 className="tw:my-3">{t('Pinned')}</h2>
          <SortGroup cards={pinned} haptics={haptics} onChange={setPinned} />
        </>
      )}
      {others.length > 0 && (
        <>
          <h2 className="tw:my-3">{pinned.length ? t('Other cards') : t('Cards')}</h2>
          <SortGroup cards={others} haptics={haptics} onChange={setOthers} />
        </>
      )}
    </main>
  )
}
