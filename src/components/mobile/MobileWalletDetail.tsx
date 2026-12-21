import { FillGuide, RenameRelated, TransferDetail } from './DetailSheets'
import { RelatedCardSheet } from './RelatedCardSheet'
import type { RelatedCardMode } from './walletRecords'
import { useBackAction } from './useBackAction'
import { isEmployment, type TimelineNote } from './timeline'
import {
  Archive,
  CalendarClock,
  Copy,
  Paperclip,
  BriefcaseBusiness,
  ChevronLeft,
  Ellipsis,
  FileDown,
  Layers,
  FolderOpen,
  ScanLine,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import type { Wallet, WalletAttachment, WalletField } from './mobileData'
import { ExportDetails } from './ExportDetails'
import { WalletSheet } from './WalletSheet'
import { DetailRow } from './DetailRow'
import { CardHeading, SelectionBar, IconButton, DetailAction } from './WalletUI'
import { hasDetail, visibleFields, detailCount, cardCount } from './walletDisplay'
import { MobileAttachments } from './MobileAttachments'

interface Props {
  compact: boolean
  tapToEdit: boolean
  autoHide: boolean
  focusId?: string
  onScan: () => void
  onSchedule: () => void
  wallet: Wallet
  timelineNote?: TimelineNote
  onCheckTimeline: (field: WalletField) => string | undefined
  onOverview?: () => void
  selectedFields: string[]
  selectedCount: number
  onToggle: (field: WalletField) => void
  onBack: () => void
  onAllDetails: () => void
  onFavourite: (field: WalletField) => void
  onCopyField: (field: WalletField) => void
  onCopy: () => void
  onClear: () => void
  onEditCard: () => void
  onSaveValue: (field: WalletField) => void
  onDuplicate: () => void
  onArchive: () => void
  onEditField: (field: WalletField) => void
  destinations: Wallet[]
  onTransfer: (field: WalletField, target: Wallet) => void
  onUpdate: (changes: Pick<Wallet, 'hideEmpty'> | Pick<Wallet, 'title'>) => void
  onMoveField: (field: WalletField, direction: -1 | 1) => void
  onAddField: () => void
  onDeleteField: (field: WalletField) => void
  onDeleteCard: () => void
  canDeleteCard: boolean
  canDeleteFields: boolean
  onAddAttachment: (field: WalletField, file: File) => Promise<void>
  onDeleteAttachment: (field: WalletField, attachment: WalletAttachment) => Promise<boolean>
  onViewEmploymentHistory: () => void
  subcards?: Wallet[]
  onAddSubcard: (title: string, mode: RelatedCardMode) => void
  onOpenSubcard?: (wallet: Wallet) => void
  isSubcard?: boolean
}

const requiredFields: Record<string, string[]> = {
  id: ['full-name', 'email', 'mobile'],
  pay: ['ctc', 'fixed', 'variable'],
  pf: ['uan'],
}

export function MobileWalletDetail(props: Props) {
  useBackAction(props.onBack)
  const {
    wallet,
    selectedFields,
    selectedCount,
    onBack,
    onEditCard,
    onAllDetails,
    onAddField,
    onDeleteCard,
    canDeleteCard,
    canDeleteFields,
    subcards = [],
    onAddSubcard,
    onOpenSubcard,
    isSubcard,
  } = props
  const [renaming, setRenaming] = useState(false)
  const [transfer, setTransfer] = useState<WalletField>()
  const [guide, setGuide] = useState(false)
  const visible = visibleFields(wallet.fields)
  const emptyCount = visible.filter((field) => !hasDetail(field)).length
  const fields = wallet.hideEmpty
    ? visible.filter((field) => hasDetail(field) || field.id === props.focusId)
    : visible
  const filled = fields.filter((field) => field.value.trim())
  const allPicked = filled.length > 0 && filled.every((field) => selectedFields.includes(field.id))
  function toggleAll() {
    for (const field of filled) {
      if (allPicked || !selectedFields.includes(field.id)) props.onToggle(field)
    }
  }

  const [fileScope, setFileScope] = useState<string | null>(null)
  const fileCount = wallet.fields.reduce((sum, field) => sum + (field.attachments?.length ?? 0), 0)
  const [adding, setAdding] = useState<'related' | 'employer'>()
  const explanation = wallet.fields.find((f) => f.label === 'Gap explanation')
  const employment = isEmployment(wallet) || wallet.id === 'work'
  const [more, setMore] = useState(false)
  const [exporting, setExporting] = useState(false)
  const hero = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLElement>(null)
  useEffect(() => {
    const card = hero.current,
      heading = title.current
    if (!card || !heading) return
    const update = () => {
      const height = card.offsetHeight
      const ratio = Math.min(
        1,
        Math.max(
          0,
          (heading.parentElement!.getBoundingClientRect().bottom -
            card.getBoundingClientRect().top) /
            height,
        ),
      )
      card.style.setProperty('--collapse', String(ratio))
      heading.hidden = ratio < 0.95
    }
    const focus = card.parentElement?.querySelector('.focused-detail')
    focus?.scrollIntoView({ block: 'center' })
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [props.focusId])
  return (
    <main className="mobile-content wallet-detail">
      <header className="detail-toolbar tw:flex tw:items-center tw:gap-2">
        <IconButton label="Go back" onClick={onBack}>
          <ChevronLeft size={20} />
        </IconButton>
        <strong className="tw:flex-1 tw:truncate" ref={title} hidden>
          {wallet.title}
        </strong>
        <button className="soft-button tw:ml-auto" aria-label="Add detail" onClick={onAddField}>
          <Plus size={16} />
          Detail
        </button>
        {!isSubcard && (
          <button
            className="soft-button add-related"
            aria-label="Add related card"
            onClick={() => setAdding('related')}
          >
            <Plus size={16} /> Related
          </button>
        )}
        <IconButton label="More actions" onClick={() => setMore(true)}>
          <Ellipsis size={19} />
        </IconButton>
      </header>
      <div className="detail-hero" ref={hero}>
        <div>
          <CardHeading
            card={wallet}
            compact={props.compact}
            accessory={
              fileCount > 0 && (
                <button
                  className="file-count"
                  aria-label={'View attachments, ' + fileCount}
                  onClick={() => setFileScope('')}
                >
                  <Paperclip size={16} />
                  {fileCount}
                </button>
              )
            }
          />
        </div>
      </div>
      {props.onOverview && (
        <button className="soft-button tw:w-full tw:mt-3" onClick={props.onOverview}>
          <Layers size={17} /> View card and related details
        </button>
      )}
      {props.timelineNote && (
        <div className="wallet-panel tw:mt-3" role="status">
          <div className="tw:py-3">
            <p>{props.timelineNote.message}</p>
            {explanation && props.timelineNote.kind === 'gap' && (
              <button className="text-action" onClick={() => props.onEditField(explanation)}>
                {explanation.value ? 'Edit gap explanation' : 'Explain this gap'}
              </button>
            )}
          </div>
        </div>
      )}
      {visible.length > 0 && (
        <>
          <div className="section-heading">
            <h2>Details</h2>
            <button className="text-action" onClick={toggleAll} disabled={!filled.length}>
              {allPicked ? 'Clear' : 'Select all'}
            </button>
          </div>
          {emptyCount > 0 && (
            <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-1 tw:mb-2">
              <button className="soft-button" onClick={() => setGuide(true)}>
                {visible.length === emptyCount ? 'Fill in details' : 'Continue filling'} ·{' '}
                {emptyCount}
              </button>
              <button
                className="text-action"
                onClick={() => props.onUpdate({ hideEmpty: !wallet.hideEmpty })}
              >
                {wallet.hideEmpty ? 'Show' : 'Hide'} empty
              </button>
            </div>
          )}
          {!!filled.length && (
            <p className="muted tw:mb-2">
              {props.tapToEdit && !selectedCount
                ? 'Tap to edit or press and hold to select.'
                : 'Tap a saved answer to select it for copying.'}
            </p>
          )}
          {!fields.length ? (
            <p className="muted">Empty details are hidden.</p>
          ) : (
            <div className="wallet-panel">
              {fields.map((field, index) => (
                <div key={field.id}>
                  {field.section && fields[index - 1]?.section !== field.section && (
                    <h3 className="card-kicker tw:pt-4">{field.section}</h3>
                  )}
                  <DetailRow
                    onFiles={() => setFileScope(field.id)}
                    autoHide={props.autoHide}
                    focused={field.id === props.focusId}
                    field={field}
                    tapToEdit={props.tapToEdit && !selectedCount}
                    picked={selectedFields.includes(field.id)}
                    canDelete={canDeleteFields && !requiredFields[wallet.id]?.includes(field.id)}
                    onTransfer={props.destinations.length ? () => setTransfer(field) : undefined}
                    actions={props}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {!!subcards.length && (
        <>
          <div className="section-heading">
            <h2>{wallet.id === 'work' ? 'Employment records' : 'Related cards'}</h2>
          </div>
          <div className="wallet-panel">
            {subcards.map((card) => (
              <button
                key={card.id}
                className="data-row tw:w-full tw:justify-between tw:text-left"
                onClick={() => onOpenSubcard?.(card)}
              >
                <Layers size={16} />
                <strong className="tw:flex-1">{card.title}</strong>
                <small>{detailCount(cardCount(card))}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {!visible.length && !subcards.length && (
        <div className="tw:text-center tw:my-10">
          <FolderOpen size={30} />
          <h2>What goes here?</h2>
          <p className="muted tw:my-3">Start with a number, date or document.</p>
          <button className="primary-action" onClick={onAddField}>
            <Plus size={17} />
            Add your first detail
          </button>
          <button className="text-action" onClick={props.onScan}>
            <ScanLine size={16} />
            Scan a document
          </button>
        </div>
      )}
      <DetailAction selecting={selectedCount > 0} onClick={onAllDetails}>
        View all details
      </DetailAction>
      {!!selectedCount && (
        <SelectionBar count={selectedCount} onCopy={props.onCopy} onClear={props.onClear} />
      )}
      {fileScope !== null && (
        <MobileAttachments
          fields={
            fileScope ? wallet.fields.filter((field) => field.id === fileScope) : wallet.fields
          }
          onClose={() => setFileScope(null)}
          onAdd={props.onAddAttachment}
          onDelete={async (field, file) => {
            if (await props.onDeleteAttachment(field, file)) setFileScope(null)
          }}
        />
      )}
      {adding && (
        <RelatedCardSheet
          parent={wallet}
          employer={adding === 'employer'}
          onClose={() => setAdding(undefined)}
          onAdd={onAddSubcard}
        />
      )}
      {guide && (
        <FillGuide
          card={wallet}
          onSave={props.onSaveValue}
          onCheckTimeline={props.onCheckTimeline}
          onClose={() => setGuide(false)}
        />
      )}
      {transfer && (
        <TransferDetail
          cards={props.destinations}
          field={transfer}
          onClose={() => setTransfer(undefined)}
          onTransfer={(target) => {
            props.onTransfer(transfer, target)
            setTransfer(undefined)
          }}
        />
      )}
      {renaming && (
        <RenameRelated
          card={wallet}
          onClose={() => setRenaming(false)}
          onRename={(title) => {
            props.onUpdate({ title })
            setRenaming(false)
          }}
        />
      )}
      {more && (
        <WalletSheet title={wallet.title} onClose={() => setMore(false)}>
          <div className="wallet-panel action-list">
            {isSubcard && (
              <button
                onClick={() => {
                  setMore(false)
                  setRenaming(true)
                }}
              >
                <Pencil size={16} />
                Rename related card
              </button>
            )}
            {!isSubcard && (
              <button onClick={onEditCard}>
                <Pencil size={16} />
                Edit card
              </button>
            )}
            {!isSubcard && (
              <button
                onClick={() => {
                  setMore(false)
                  setAdding('related')
                }}
              >
                <Layers size={17} />
                Add related card
              </button>
            )}
            <button
              disabled={!wallet.fields.length}
              onClick={() => {
                setMore(false)
                setFileScope('')
              }}
            >
              <Paperclip size={17} />
              View attachments ({fileCount})
            </button>
            <button
              onClick={() => {
                setMore(false)
                setExporting(true)
              }}
            >
              <FileDown size={17} />
              Save as PDF
            </button>
            {canDeleteCard && (
              <>
                <button
                  onClick={() => {
                    setMore(false)
                    props.onDuplicate()
                  }}
                >
                  <Copy size={17} />
                  Duplicate card
                </button>
                <button
                  onClick={() => {
                    setMore(false)
                    props.onArchive()
                  }}
                >
                  <Archive size={17} />
                  Archive card
                </button>
              </>
            )}
            {!isSubcard && employment && (
              <button
                onClick={() => {
                  setMore(false)
                  setAdding('employer')
                }}
              >
                <BriefcaseBusiness size={17} /> Add employer
              </button>
            )}
            <button onClick={props.onSchedule}>
              <CalendarClock size={17} />
              Schedule
            </button>
            <button onClick={props.onScan}>
              <ScanLine size={17} />
              Scan a document
            </button>
            {wallet.id === 'work' && (
              <button onClick={props.onViewEmploymentHistory}>
                <BriefcaseBusiness size={17} />
                Employment history
              </button>
            )}
            {(canDeleteCard || isSubcard) && (
              <button
                className="danger"
                onClick={() => {
                  setMore(false)
                  onDeleteCard?.()
                }}
              >
                <Trash2 size={17} />
                {isSubcard ? 'Delete related card' : 'Move to recycle bin'}
              </button>
            )}
          </div>
        </WalletSheet>
      )}
      {exporting && (
        <ExportDetails
          cards={[wallet]}
          title={wallet.title}
          picked={selectedFields}
          onClose={() => setExporting(false)}
        />
      )}
    </main>
  )
}
