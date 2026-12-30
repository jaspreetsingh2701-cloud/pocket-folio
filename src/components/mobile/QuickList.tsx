import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useRef, useState } from 'react'
import {
  Archive,
  Bell,
  Copy,
  Ellipsis,
  FileDown,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { CategoryIcon, CategorySheet, ListEditor, ItemActions } from './ListSheets'
import { ExportDetails } from './ExportDetails'
import { WalletSheet } from './WalletSheet'
import { CardLink, IconButton } from './WalletUI'
import { CardDetailHeader } from './CardDetailHeader'
import { listProgress } from './walletDisplay'
import { SortableItems } from './SortableItems'
import {
  groupItems,
  reorderItems,
  listCategories,
  parseItems,
  unassigned,
  updateListItems,
} from './listItems'
import type { ListCategory, Wallet, WalletField, ScheduleItem } from './mobileData'
import './quickList.css'

interface Props {
  card: Wallet
  compact: boolean
  lists: Wallet[]
  reminders: ScheduleItem[]
  onReminder: (item: WalletField) => void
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

type Sheet =
  'lists' | 'rename' | 'actions' | 'export' | { type: 'category' | 'edit' | 'options'; id: string }

function ItemEntry({
  listId,
  onAdd,
  initialFocus,
}: {
  listId: string
  onAdd: (items: WalletField[]) => void
  initialFocus: boolean
}) {
  const { t } = useLanguage()
  // Keep unfinished text when switching lists. Leaving the list screen clears drafts.
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const text = drafts[listId] ?? ''
  const setText = (value: string) => setDrafts((current) => ({ ...current, [listId]: value }))
  const input = useRef<HTMLTextAreaElement>(null)
  const insertingNewline = useRef(false)
  const tooLong =
    text.length > limits.paste ||
    text.split(/\r?\n/).some((line) => line.trim().length > limits.listItem)
  function add() {
    if (tooLong) return
    const items = parseItems(text)
    if (items.length) onAdd(items)
    setText('')
    input.current?.focus()
  }
  return (
    <>
      <div className="tw:flex tw:items-end tw:gap-2 tw:mt-[17px]">
        <textarea
          key={listId}
          ref={input}
          aria-label={t('Add an item')}
          placeholder={t('Add an item…')}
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
        <button
          aria-label={t('Add item')}
          className="primary-action list-add"
          disabled={tooLong}
          onClick={add}
        >
          <Plus size={22} />
        </button>
      </div>
      {tooLong && (
        <p role="alert">
          {t('This value is too long.')} ({limits.listItem})
        </p>
      )}
    </>
  )
}

export default function QuickList({
  card,
  compact,
  lists,
  reminders,
  onReminder,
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
  const { t } = useLanguage()
  const [sheet, setSheet] = useState<Sheet>()
  const close = () => setSheet(undefined)
  const byItem = new Map(reminders.map((event) => [event.listItemId, event]))
  const categories = listCategories(lists)
  const categoryFor = (name: string) => categories.find((entry) => entry.name === name)
  const { fields, list } = card
  if (!list) return null
  const assigned = fields.some((item) => item.label !== unassigned)
  const groups = groupItems(fields, list.grouped, categories)
  const target = typeof sheet === 'object' ? fields.find((item) => item.id === sheet.id) : undefined
  const targetGroup = target && groups.find((group) => group.items.includes(target))?.items
  function update(item: WalletField, category?: ListCategory) {
    const next = fields.map((field) =>
      field.id === item.id ? { ...item, updatedAt: new Date().toISOString() } : field,
    )
    onChange(updateListItems(card, next, category))
    close()
  }
  return (
    <main className="mobile-content quick-list">
      <CardDetailHeader
        card={card}
        compact={compact}
        focusId={focusId}
        onBack={onBack}
        onRename={() => setSheet('rename')}
      >
        <button
          className="text-action list-switch"
          aria-label={t('My lists')}
          onClick={() => setSheet('lists')}
        >
          <List size={17} />
          <span>{t('My lists')}</span>
        </button>
        <button className="soft-button tw:ml-auto" onClick={onNew}>
          <Plus size={17} />
          {t('New list')}
        </button>
        <IconButton label={t('List actions')} onClick={() => setSheet('actions')}>
          <Ellipsis size={18} />
        </IconButton>
      </CardDetailHeader>
      <span className="tw:sr-only" role="status">
        {listProgress(fields)}
      </span>
      <ItemEntry
        listId={card.id}
        initialFocus={!fields.length}
        onAdd={(items) => onChange({ ...card, fields: [...fields, ...items] })}
      />
      <div className="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:mt-2 tw:mb-[3px] tw:min-h-11">
        <h2>{t('Items')}</h2>
        {assigned && (
          <button
            className="text-action"
            aria-pressed={list.grouped}
            onClick={() => onChange({ ...card, list: { ...list, grouped: !list.grouped } })}
          >
            {list.grouped ? (
              <>
                <List size={16} />
                {t('Original order')}
              </>
            ) : (
              <>
                <LayoutGrid size={16} />
                {t('Group by category')}
              </>
            )}
          </button>
        )}
      </div>
      {!fields.length ? (
        <div className="wallet-panel tw:text-center">
          <div className="tw:grid tw:place-items-center tw:gap-2 tw:p-5">
            <List size={22} />
            <h2>{t('Start typing above')}</h2>
            <p className="muted">{t('Add one item or paste several lines at once.')}</p>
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
            <SortableItems
              items={group.items}
              onOptions={(item) => setSheet({ type: 'options', id: item.id })}
              focusId={focusId}
              onMove={(from, to) =>
                onChange({ ...card, fields: reorderItems(fields, group.items, from, to) })
              }
            >
              {(item) => {
                const reminder = byItem.get(item.id)
                const category = categoryFor(item.label)
                const checked = !!item.listItem?.checked
                return (
                  <>
                    <label className="tw:grid tw:place-items-center tw:shrink-0 tw:size-11">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={'Check ' + item.value}
                        onChange={() =>
                          update({
                            ...item,
                            listItem: { ...item.listItem, checked: !checked },
                          })
                        }
                      />
                    </label>
                    <button
                      className="list-word"
                      aria-label={item.value}
                      aria-haspopup="dialog"
                      onClick={() => setSheet({ type: 'options', id: item.id })}
                    >
                      <span>{item.value}</span>
                      {item.listItem?.note && <small>{item.listItem.note}</small>}
                      {category && !list.grouped && (
                        <small>
                          <CategoryIcon category={category} size={13} />
                          {category.name}
                        </small>
                      )}
                      {reminder && (
                        <small className="item-reminder">
                          <Bell size={13} />
                          {new Date(reminder.startsAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </small>
                      )}
                    </button>
                  </>
                )
              }}
            </SortableItems>
          </section>
        ))
      )}
      {fields.length > 0 && (
        <p className="muted tw:mt-3 tw:text-center">
          {t('Tap for options')}{' '}
          {groups.some((group) => group.items.length > 1) && ' · Drag to reorder'}
        </p>
      )}
      {sheet === 'lists' && (
        <WalletSheet title={t('My lists')} onClose={close}>
          <div className={compact ? 'wallet-panel' : 'tw:grid tw:gap-4'}>
            {lists
              .filter((entry) => !entry.archived || entry.id === card.id)
              .map((entry) => (
                <CardLink
                  key={entry.id}
                  card={entry}
                  compact={compact}
                  current={entry.id === card.id}
                  onOpen={() => {
                    close()
                    onSwitch(entry)
                  }}
                />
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
        (sheet.type === 'options' && targetGroup ? (
          <ItemActions
            item={target}
            group={targetGroup}
            reminder={byItem.get(target.id)}
            onClose={close}
            onEdit={() => setSheet({ type: 'edit', id: target.id })}
            onCategory={() => setSheet({ type: 'category', id: target.id })}
            onReminder={() => {
              close()
              onReminder(target)
            }}
            onMove={(to) => {
              onChange({ ...card, fields: reorderItems(fields, targetGroup, target.id, to) })
              close()
            }}
            onRemove={() => {
              close()
              onRemoveItem(target)
            }}
          />
        ) : sheet.type === 'category' ? (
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
              update({
                ...target,
                value,
                listItem: { checked: !!target.listItem?.checked, note },
              })
            }
          />
        ))}
      {sheet === 'actions' && (
        <WalletSheet title={card.title} onClose={close}>
          <div className="wallet-panel action-list">
            <button onClick={() => setSheet('rename')}>
              <Pencil size={17} />
              {t('Rename list')}
            </button>
            <button onClick={() => setSheet('export')} disabled={!fields.length}>
              <FileDown size={17} />
              {t('Save as PDF')}
            </button>
            <button
              onClick={() => {
                close()
                onDuplicate()
              }}
            >
              <Copy size={17} />
              {t('Duplicate list')}
            </button>
            {!card.archived && (
              <button
                onClick={() => {
                  close()
                  onArchive()
                }}
              >
                <Archive size={17} />
                {t('Archive list')}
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
              {t('Move to recycle bin')}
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
