import { useState, type ReactNode } from 'react'
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  sortableKeyboardCoordinates,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props {
  items: WalletField[]
  focusId?: string
  onMove: (from: string, to: string) => void
  children: (item: WalletField) => ReactNode
}

export function SortableItems({ items, focusId, onMove, children }: Props) {
  const [lifted, setLifted] = useState<WalletField>()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setLifted(items.find((item) => item.id === active.id))}
      onDragCancel={() => setLifted(undefined)}
      onDragEnd={({ active, over }) => {
        setLifted(undefined)
        if (over && active.id !== over.id) onMove(String(active.id), String(over.id))
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="wallet-panel list-items">
          {items.map((item) => (
            <SortableItem
              key={item.id}
              item={item}
              focused={item.id === focusId}
              single={items.length === 1}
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
  children,
}: {
  item: WalletField
  focused: boolean
  single: boolean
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
        >
          <GripVertical size={17} />
        </button>
      )}
    </div>
  )
}
