import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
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
  const { t } = useLanguage()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('Basket')
  const duplicate = [...categories.map((c) => c.name), unassigned].some(
    (label) => label.toLowerCase() === name.trim().toLowerCase(),
  )
  if (creating)
    return (
      <WalletSheet title={t('New category')} onClose={() => setCreating(false)}>
        <form
          className="tw:grid tw:gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() && !duplicate) onMove({ name: name.trim(), icon })
          }}
        >
          <label className="form-label">
            {t('Category name')}{' '}
            <input
              value={name}
              maxLength={limits.category}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('Bakery')}
              autoComplete="off"
            />
          </label>
          {duplicate && <small role="alert">{t('This category already exists.')}</small>}
          <small>{t('Choose an icon')}</small>
          <div
            role="group"
            aria-label={t('Choose an icon')}
            className="tw:grid tw:grid-cols-4 tw:gap-2"
          >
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
            {t('Create and move item')}
          </button>
        </form>
      </WalletSheet>
    )
  return (
    <WalletSheet title={t('Move to category')} onClose={onClose}>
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
        {t('New category')}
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
  const { t } = useLanguage()
  const [name, setName] = useState(item?.value ?? title)
  const [note, setNote] = useState(item?.listItem?.note ?? '')
  return (
    <WalletSheet title={item ? t('Edit item') : t('Rename list')} onClose={onClose}>
      <form
        className="tw:grid tw:gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) onSave(name.trim(), note.trim())
        }}
      >
        <label className="form-label">
          {item ? t('Item') : t('List name')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            maxLength={item ? Math.max(item.value.length, limits.listItem) : limits.card}
          />
        </label>
        {item && (
          <label className="form-label">
            {t('Note (optional)')}{' '}
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('Size, brand or other details')}
              maxLength={limits.listNote}
            />
          </label>
        )}
        <button className="primary-action" disabled={!name.trim()}>
          {t('Save')}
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
  const { t } = useLanguage()
  const index = group.indexOf(item)
  const previous = group[index - 1]
  const next = group[index + 1]
  return (
    <WalletSheet title={t('Item options')} onClose={onClose}>
      <p className="tw:mb-3 tw:font-semibold tw:wrap-anywhere">{item.value}</p>
      <div className="wallet-panel action-list">
        <button onClick={onEdit}>
          <Pencil size={17} />
          {t('Edit item')}
        </button>
        <button onClick={onCategory}>
          <Tag size={17} />
          {t('Move to category')}
        </button>
        <button onClick={onReminder}>
          <Bell size={17} />
          {reminder ? t('Edit reminder') : t('Set reminder')}
        </button>
        {previous && (
          <button onClick={() => onMove(previous.id)}>
            <ArrowUp size={17} />
            {t('Move up')}
          </button>
        )}
        {next && (
          <button onClick={() => onMove(next.id)}>
            <ArrowDown size={17} />
            {t('Move down')}
          </button>
        )}
        <button className="danger" onClick={onRemove}>
          <Trash2 size={17} />
          {t('Remove item')}
        </button>
      </div>
    </WalletSheet>
  )
}
