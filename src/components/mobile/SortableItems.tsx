import { useState, type ReactNode } from 'react'
import {
  closestCenter,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props {
  items: WalletField[]
  focusId?: string
  onOptions: (item: WalletField) => void
  onMove: (from: string, to: string) => void
  children: (item: WalletField) => ReactNode
}

export function SortableItems({ items, focusId, onMove, onOptions, children }: Props) {
  const [lifted, setLifted] = useState<WalletField>()
  const [announcement, setAnnouncement] = useState('')
  function moveByKey(index: number, direction: number) {
    const next = index + direction
    if (lifted || !items[next]) return
    onMove(items[index].id, items[next].id)
    setAnnouncement('Moved to position ' + (next + 1) + ' of ' + items.length)
  }
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  return (
    <DndContext
      sensors={sensors}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Drag or use the up and down arrow keys to reorder. Press Enter for item options.',
        },
      }}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setLifted(items.find((item) => item.id === active.id))}
      onDragCancel={() => setLifted(undefined)}
      onDragEnd={({ active, over }) => {
        setLifted(undefined)
        if (over && active.id !== over.id) onMove(String(active.id), String(over.id))
      }}
    >
      <span className="tw:sr-only" role="status">
        {announcement}
      </span>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="wallet-panel list-items">
          {items.map((item, index) => (
            <SortableItem
              key={item.id}
              item={item}
              focused={item.id === focusId}
              single={items.length === 1}
              onStep={(direction) => moveByKey(index, direction)}
              onOptions={() => onOptions(item)}
            >
              {children(item)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {lifted && (
          <div className="list-drag-preview">
            <span className="tw:flex-1">{lifted.value}</span>
            <GripVertical size={18} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function SortableItem({
  item,
  focused,
  single,
  onStep,
  onOptions,
  children,
}: {
  item: WalletField
  focused: boolean
  single: boolean
  onStep: (direction: 1 | -1) => void
  onOptions: () => void
  children: ReactNode
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: single })
  return (
    <div
      ref={setNodeRef}
      className={focused ? 'focused-detail' : undefined}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.25 : 1,
      }}
    >
      {children}
      {!single && (
        <button
          className="sort-grip"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={'Move ' + item.value}
          aria-keyshortcuts="ArrowUp ArrowDown"
          aria-haspopup="dialog"
          onClick={onOptions}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
            event.preventDefault()
            const handle = event.currentTarget
            onStep(event.key === 'ArrowUp' ? -1 : 1)
            // DOM reordering can clear focus on the moved button.
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) handle.focus()
            })
          }}
        >
          <GripVertical size={17} />
        </button>
      )}
    </div>
  )
}
