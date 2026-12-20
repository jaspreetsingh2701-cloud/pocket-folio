import {
  Archive,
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
import { visibleFields, detailCount, cardCount } from './walletDisplay'
import { MobileAttachments } from './MobileAttachments'

interface Props {
  compact: boolean
  autoHide: boolean
  focusId?: string
  onScan: () => void
  wallet: Wallet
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
  onMoveField: (field: WalletField, direction: -1 | 1) => void
  onAddField: () => void
  onDeleteField: (field: WalletField) => void
  onDeleteCard: () => void
  canDeleteCard: boolean
  canDeleteFields: boolean
  onAddAttachment: (field: WalletField, file: File) => Promise<void>
  onDeleteAttachment: (field: WalletField, attachment: WalletAttachment) => void
  onViewEmploymentHistory: () => void
  subcards?: Wallet[]
  onAddSubcard?: (title: string) => void
  onOpenSubcard?: (wallet: Wallet) => void
  isSubcard?: boolean
}

const requiredFields: Record<string, string[]> = {
  id: ['full-name', 'email', 'mobile'],
  pay: ['ctc', 'fixed', 'variable'],
  pf: ['uan'],
}

export function MobileWalletDetail(props: Props) {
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
  const fields = visibleFields(wallet.fields)
  const filled = fields.filter((field) => field.value.trim())
  const allPicked = filled.length > 0 && filled.every((field) => selectedFields.includes(field.id))
  function toggleAll() {
    for (const field of filled) {
      if (allPicked || !selectedFields.includes(field.id)) props.onToggle(field)
    }
  }

  const [fileScope, setFileScope] = useState<string | null>(null)
  const fileCount = wallet.fields.reduce((sum, field) => sum + (field.attachments?.length ?? 0), 0)
  const [addingSubcard, setAddingSubcard] = useState(false)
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
      {fields.length > 0 && (
        <>
          <div className="section-heading">
            <h2>Details</h2>
            <button className="text-action" onClick={toggleAll} disabled={!filled.length}>
              {allPicked ? 'Clear' : 'Select all'}
            </button>
          </div>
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
                  picked={selectedFields.includes(field.id)}
                  canDelete={canDeleteFields && !requiredFields[wallet.id]?.includes(field.id)}
                  actions={props}
                />
              </div>
            ))}
          </div>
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
      {!fields.length && !subcards.length && (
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
          onDelete={props.onDeleteAttachment}
        />
      )}
      {addingSubcard && (
        <WalletSheet title="Add related card" onClose={() => setAddingSubcard(false)}>
          <form
            className="tw:grid tw:gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
              if (name) {
                setAddingSubcard(false)
                onAddSubcard?.(name)
              }
            }}
          >
            <label>
              Related card name
              <input name="name" required maxLength={60} pattern=".*\S.*" />
            </label>
            <button className="primary-action">Add related card</button>
          </form>
        </WalletSheet>
      )}
      {more && (
        <WalletSheet title={wallet.title} onClose={() => setMore(false)}>
          <div className="wallet-panel action-list">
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
                  setAddingSubcard(true)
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
            {canDeleteCard && (
              <button
                className="danger"
                onClick={() => {
                  setMore(false)
                  onDeleteCard?.()
                }}
              >
                <Trash2 size={17} />
                Move to recycle bin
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
