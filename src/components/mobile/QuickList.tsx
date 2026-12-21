import { useEffect, useRef, useState } from 'react'
import {
  Archive,
  Check,
  ChevronLeft,
  Copy,
  Ellipsis,
  FileDown,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  ShoppingBasket,
  Trash2,
} from 'lucide-react'
import { CategoryIcon, CategorySheet, ListEditor } from './ListSheets'
import { ExportDetails } from './ExportDetails'
import { WalletSheet } from './WalletSheet'
import { IconButton } from './WalletUI'
import { useBackAction } from './useBackAction'
import { listProgress } from './walletDisplay'
import { groupItems, listCategories, parseItems, unassigned, updateListItems } from './listItems'
import type { ListCategory, Wallet, WalletField } from './mobileData'
import './quickList.css'

interface Props {
  card: Wallet
  lists: Wallet[]
  focusId?: string
  onChange: (card: Wallet) => void
  onBack: () => void
  onNew: () => void
  onSwitch: (card: Wallet) => void
  onRemoveItem: (item: WalletField) => void
  onDuplicate: () => void
  onArchive: () => void
  onDelete: () => void
}

type Sheet = 'lists' | 'rename' | 'actions' | 'export' | { type: 'category' | 'edit'; id: string }

function ItemEntry({
  listId,
  onAdd,
  initialFocus,
}: {
  listId: string
  onAdd: (items: WalletField[]) => void
  initialFocus: boolean
}) {
  // Keep unfinished text when switching lists. Leaving the list screen clears drafts.
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const text = drafts[listId] ?? ''
  const setText = (value: string) => setDrafts((current) => ({ ...current, [listId]: value }))
  const input = useRef<HTMLTextAreaElement>(null)
  const insertingNewline = useRef(false)
  function add() {
    const items = parseItems(text)
    if (items.length) onAdd(items)
    setText('')
    input.current?.focus()
  }
  return (
    <div className="tw:flex tw:items-end tw:gap-2 tw:mt-[17px]">
      <textarea
        key={listId}
        ref={input}
        aria-label="Add an item"
        placeholder="Add an item…"
        rows={Math.min(5, text.split('\n').length)}
        autoFocus={initialFocus}
        autoComplete="off"
        enterKeyHint="done"
        value={text}
        onChange={(e) => {
          // Some Android keyboards emit insertLineBreak without an Enter keydown.
          const event = e.nativeEvent as InputEvent
          if (
            event.inputType === 'insertLineBreak' &&
            !event.isComposing &&
            !insertingNewline.current
          )
            add()
          else setText(e.target.value)
        }}
        onKeyUp={() => {
          insertingNewline.current = false
        }}
        onKeyDown={(e) => {
          insertingNewline.current = e.shiftKey
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            add()
          }
        }}
      />
      <button aria-label="Add item" className="primary-action list-add" onClick={add}>
        <Plus size={22} />
      </button>
    </div>
  )
}

export default function QuickList({
  card,
  lists,
  focusId,
  onChange,
  onBack,
  onNew,
  onSwitch,
  onRemoveItem,
  onDuplicate,
  onArchive,
  onDelete,
}: Props) {
  useBackAction(onBack)
  const [sheet, setSheet] = useState<Sheet>()
  const focus = useRef<HTMLDivElement>(null)
  useEffect(() => {
    focus.current?.scrollIntoView({ block: 'center' })
  }, [focusId])
  const close = () => setSheet(undefined)
  const categories = listCategories(lists)
  const categoryFor = (name: string) => categories.find((entry) => entry.name === name)
  const { fields, list } = card
  if (!list) return null
  const assigned = fields.some((item) => item.label !== unassigned)
  const groups = groupItems(fields, list.grouped, categories)
  const target = typeof sheet === 'object' ? fields.find((item) => item.id === sheet.id) : undefined
  const SymbolIcon = /shop|grocer/i.test(card.title) ? ShoppingBasket : List
  function update(item: WalletField, category?: ListCategory) {
    const next = fields.map((field) =>
      field.id === item.id ? { ...item, updatedAt: new Date().toISOString() } : field,
    )
    onChange(updateListItems(card, next, category))
    close()
  }
  return (
    <main className="mobile-content quick-list">
      <nav aria-label="Lists" className="tw:flex tw:gap-2 tw:items-center tw:mb-2">
        <IconButton label="Go back" onClick={onBack}>
          <ChevronLeft size={20} />
        </IconButton>
        <button className="text-action" onClick={() => setSheet('lists')}>
          <List size={17} />
          My lists
        </button>
        <button className="soft-button tw:ml-auto" onClick={onNew}>
          <Plus size={17} />
          New list
        </button>
        <IconButton label="List actions" onClick={() => setSheet('actions')}>
          <Ellipsis size={18} />
        </IconButton>
      </nav>
      <header className="list-cover">
        <span className="tw:block tw:text-[10px] tw:font-bold tw:tracking-[1.6px] tw:uppercase">
          Pocket Vault
        </span>
        <h1>
          <button aria-label="Rename list" onClick={() => setSheet('rename')}>
            <span>{card.title}</span>
            <Pencil size={14} className="tw:shrink-0 tw:opacity-80" />
          </button>
        </h1>
        <div role="status" className="tw:text-[13px] tw:tabular-nums tw:mt-[5px]">
          {listProgress(fields)}
        </div>
        <svg
          className="list-rosette"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
          strokeWidth=".85"
          aria-hidden
        >
          {Array.from({ length: 30 }, (_, index) => (
            <ellipse
              key={index}
              cx="80"
              cy="80"
              rx="76"
              ry="31"
              transform={`rotate(${index * 6} 80 80)`}
            />
          ))}
        </svg>
        <SymbolIcon
          aria-hidden
          size={28}
          className="tw:absolute tw:top-1/2 tw:-translate-y-1/2 tw:right-[41px]"
        />
      </header>
      <ItemEntry
        listId={card.id}
        initialFocus={!fields.length}
        onAdd={(items) => onChange({ ...card, fields: [...fields, ...items] })}
      />
      <div className="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:mt-2 tw:mb-[3px] tw:min-h-11">
        <h2>Items</h2>
        {assigned && (
          <button
            className="text-action"
            aria-pressed={list.grouped}
            onClick={() => onChange({ ...card, list: { ...list, grouped: !list.grouped } })}
          >
            {list.grouped ? (
              <>
                <List size={16} />
                Original order
              </>
            ) : (
              <>
                <LayoutGrid size={16} />
                Group by category
              </>
            )}
          </button>
        )}
      </div>
      {!fields.length ? (
        <div className="wallet-panel tw:text-center">
          <div className="tw:grid tw:place-items-center tw:gap-2 tw:p-5">
            <List size={22} />
            <h2>Start typing above</h2>
            <p className="muted">Add one item or paste several lines at once.</p>
          </div>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.name}>
            {group.name && (
              <h3 className="tw:flex tw:items-center tw:gap-2 tw:mb-2 tw:mt-3 tw:text-sm">
                <CategoryIcon category={categoryFor(group.name)} />
                {group.name}
              </h3>
            )}
            <div className="wallet-panel list-items">
              {group.items.map((item) => {
                const category = categoryFor(item.label)
                const checked = !!item.listItem?.checked
                return (
                  <div
                    key={item.id}
                    ref={focusId === item.id ? focus : undefined}
                    className={focusId === item.id ? 'focused-detail' : ''}
                  >
                    <label className="tw:grid tw:place-items-center tw:shrink-0 tw:size-11">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={'Check ' + item.value}
                        onChange={() =>
                          update({ ...item, listItem: { ...item.listItem, checked: !checked } })
                        }
                      />
                    </label>
                    <button
                      className="list-word"
                      onClick={() => setSheet({ type: 'edit', id: item.id })}
                    >
                      <span>{item.value}</span>
                      {item.listItem?.note && <small>{item.listItem.note}</small>}
                    </button>
                    <button
                      className="list-tag"
                      aria-label={
                        'Category for ' + item.value + (category ? ', ' + category.name : '')
                      }
                      onClick={() => setSheet({ type: 'category', id: item.id })}
                    >
                      {category && !list.grouped ? (
                        <span>
                          <CategoryIcon category={category} size={15} />
                          {category.name}
                        </span>
                      ) : (
                        <CategoryIcon />
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        ))
      )}
      {sheet === 'lists' && (
        <WalletSheet title="My lists" onClose={close}>
          <div className="wallet-panel action-list">
            {lists
              .filter((entry) => !entry.archived || entry.id === card.id)
              .map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => {
                    close()
                    onSwitch(entry)
                  }}
                >
                  <List size={18} />
                  {entry.title}
                  {entry.id === card.id && <Check size={17} className="tw:ml-auto" />}
                </button>
              ))}
          </div>
        </WalletSheet>
      )}
      {sheet === 'rename' && (
        <ListEditor
          title={card.title}
          onClose={close}
          onSave={(title) => {
            onChange({ ...card, title })
            close()
          }}
        />
      )}
      {target &&
        typeof sheet === 'object' &&
        (sheet.type === 'category' ? (
          <CategorySheet
            item={target}
            categories={categories}
            onClose={close}
            onMove={(category) =>
              update({ ...target, label: category?.name ?? unassigned }, category)
            }
          />
        ) : (
          <ListEditor
            title={card.title}
            item={target}
            onClose={close}
            onSave={(value, note) =>
              update({ ...target, value, listItem: { checked: !!target.listItem?.checked, note } })
            }
            onRemove={() => {
              close()
              onRemoveItem(target)
            }}
          />
        ))}
      {sheet === 'actions' && (
        <WalletSheet title={card.title} onClose={close}>
          <div className="wallet-panel action-list">
            <button onClick={() => setSheet('rename')}>
              <Pencil size={17} />
              Rename list
            </button>
            <button onClick={() => setSheet('export')} disabled={!fields.length}>
              <FileDown size={17} />
              Save as PDF
            </button>
            <button
              onClick={() => {
                close()
                onDuplicate()
              }}
            >
              <Copy size={17} />
              Duplicate list
            </button>
            {!card.archived && (
              <button
                onClick={() => {
                  close()
                  onArchive()
                }}
              >
                <Archive size={17} />
                Archive list
              </button>
            )}
            <button
              className="danger"
              onClick={() => {
                close()
                onDelete()
              }}
            >
              <Trash2 size={17} />
              Move to recycle bin
            </button>
          </div>
        </WalletSheet>
      )}
      {sheet === 'export' && (
        <ExportDetails cards={[card]} title={card.title} picked={[]} onClose={close} />
      )}
    </main>
  )
}
