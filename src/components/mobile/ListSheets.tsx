import { useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  Bell,
  Pencil,
  Trash2,
  BookOpen,
  BriefcaseBusiness,
  Check,
  Coffee,
  Cross,
  Gift,
  Heart,
  House,
  Leaf,
  Luggage,
  Milk,
  Plus,
  ShoppingBasket,
  Star,
  Tag,
} from 'lucide-react'
import type { ListCategory, WalletField, ScheduleItem } from './mobileData'
import { WalletSheet } from './WalletSheet'
import { unassigned } from './listItems'

const symbols = {
  Basket: ShoppingBasket,
  Leaf,
  House,
  Milk,
  Gift,
  Work: BriefcaseBusiness,
  Luggage,
  Heart,
  Health: Cross,
  Book: BookOpen,
  Coffee,
  Star,
}

export function CategoryIcon({ category, size = 17 }: { category?: ListCategory; size?: number }) {
  const Icon =
    category && Object.hasOwn(symbols, category.icon)
      ? symbols[category.icon as keyof typeof symbols]
      : Tag
  return <Icon aria-hidden size={size} className="tw:shrink-0" />
}

interface CategoryProps {
  item: WalletField
  categories: ListCategory[]
  onClose: () => void
  onMove: (category?: ListCategory) => void
}

export function CategorySheet({ item, categories, onClose, onMove }: CategoryProps) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('Basket')
  const duplicate = [...categories.map((c) => c.name), unassigned].some(
    (label) => label.toLowerCase() === name.trim().toLowerCase(),
  )
  if (creating)
    return (
      <WalletSheet title="New category" onClose={() => setCreating(false)}>
        <form
          className="tw:grid tw:gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() && !duplicate) onMove({ name: name.trim(), icon })
          }}
        >
          <label className="form-label">
            Category name
            <input
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="Bakery"
              autoComplete="off"
            />
          </label>
          {duplicate && <small role="alert">This category already exists.</small>}
          <small>Choose an icon</small>
          <div role="group" aria-label="Choose an icon" className="tw:grid tw:grid-cols-4 tw:gap-2">
            {Object.entries(symbols).map(([key, Icon]) => (
              <button
                type="button"
                className="wallet-icon-button list-symbol"
                key={key}
                aria-label={key}
                aria-pressed={icon === key}
                onClick={() => setIcon(key)}
              >
                <Icon size={19} />
              </button>
            ))}
          </div>
          <button className="primary-action" disabled={!name.trim() || duplicate}>
            Create and move item
          </button>
        </form>
      </WalletSheet>
    )
  return (
    <WalletSheet title="Move to category" onClose={onClose}>
      <p className="muted tw:mb-3">{item.value}</p>
      <div className="wallet-panel action-list">
        {[...categories, undefined].map((category) => {
          const label = category?.name ?? unassigned
          return (
            <button
              key={label}
              aria-pressed={item.label === label}
              onClick={() => onMove(category)}
            >
              <CategoryIcon category={category} />
              {label}
              {item.label === label && <Check size={16} className="tw:ml-auto" />}
            </button>
          )
        })}
      </div>
      <button className="primary-action tw:mt-3" onClick={() => setCreating(true)}>
        <Plus size={17} />
        New category
      </button>
    </WalletSheet>
  )
}

interface EditorProps {
  title: string
  item?: WalletField
  onSave: (name: string, note: string) => void
  onClose: () => void
}

export function ListEditor({ title, item, onSave, onClose }: EditorProps) {
  const [name, setName] = useState(item?.value ?? title)
  const [note, setNote] = useState(item?.listItem?.note ?? '')
  return (
    <WalletSheet title={item ? 'Edit item' : 'Rename list'} onClose={onClose}>
      <form
        className="tw:grid tw:gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) onSave(name.trim(), note.trim())
        }}
      >
        <label className="form-label">
          {item ? 'Item' : 'List name'}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            maxLength={item ? Math.max(item.value.length, 250) : 60}
          />
        </label>
        {item && (
          <label className="form-label">
            Note (optional)
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Size, brand or other details"
              maxLength={250}
            />
          </label>
        )}
        <button className="primary-action" disabled={!name.trim()}>
          Save
        </button>
      </form>
    </WalletSheet>
  )
}

interface ItemActionsProps {
  item: WalletField
  group: WalletField[]
  reminder?: ScheduleItem
  onEdit: () => void
  onCategory: () => void
  onReminder: () => void
  onMove: (to: string) => void
  onRemove: () => void
  onClose: () => void
}

export function ItemActions({
  item,
  group,
  reminder,
  onEdit,
  onCategory,
  onReminder,
  onMove,
  onRemove,
  onClose,
}: ItemActionsProps) {
  const index = group.indexOf(item)
  const previous = group[index - 1]
  const next = group[index + 1]
  return (
    <WalletSheet title="Item options" onClose={onClose}>
      <p className="tw:mb-3 tw:font-semibold tw:wrap-anywhere">{item.value}</p>
      <div className="wallet-panel action-list">
        <button onClick={onEdit}>
          <Pencil size={17} />
          Edit item
        </button>
        <button onClick={onCategory}>
          <Tag size={17} />
          Move to category
        </button>
        <button onClick={onReminder}>
          <Bell size={17} />
          {reminder ? 'Edit reminder' : 'Set reminder'}
        </button>
        {previous && (
          <button onClick={() => onMove(previous.id)}>
            <ArrowUp size={17} />
            Move up
          </button>
        )}
        {next && (
          <button onClick={() => onMove(next.id)}>
            <ArrowDown size={17} />
            Move down
          </button>
        )}
        <button className="danger" onClick={onRemove}>
          <Trash2 size={17} />
          Remove item
        </button>
      </div>
    </WalletSheet>
  )
}
