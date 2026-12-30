import { useLanguage } from '../i18n/language'
import { FillGuide, RenameRelated, TransferDetail } from './DetailSheets'
import { RelatedCardSheet } from './RelatedCardSheet'
import type { RelatedCardMode } from './walletRecords'
import { DocumentList } from '../desktop/DocumentList'
import { CardDetailHeader } from './CardDetailHeader'
import { DetailRows } from './DetailRows'
import { isEmployment, type TimelineNote } from './timeline'
import {
  Archive,
  ListChecks,
  Eye,
  EyeOff,
  CalendarClock,
  Copy,
  Paperclip,
  BriefcaseBusiness,
  Ellipsis,
  FileDown,
  Layers,
  FolderOpen,
  ScanLine,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import type { Wallet, WalletAttachment, WalletField } from './mobileData'
import { ExportDetails } from './ExportDetails'
import { WalletSheet } from './WalletSheet'
import { DetailRow } from './DetailRow'
import { SelectionBar, IconButton, DetailAction } from './WalletUI'
import { hasDetail, visibleFields, detailCount, cardCount } from './walletDisplay'
import { MobileAttachments } from './MobileAttachments'

interface Props {
  workspace?: boolean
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
  copiedFields: string[]
  onReview: () => void
  onCopy?: () => void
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
  const { t } = useLanguage()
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
  const selectionVisible =
    selectedCount === filled.filter((field) => selectedFields.includes(field.id)).length
  const allPicked = filled.length > 0 && filled.every((field) => selectedFields.includes(field.id))
  function selectFilled() {
    for (const field of filled) {
      if (!selectedFields.includes(field.id)) props.onToggle(field)
    }
    setMore(false)
  }

  const [filesOpen, setFilesOpen] = useState(false)
  const [fileScope, setFileScope] = useState<string | null>(null)
  const fileCount = wallet.fields.reduce((sum, field) => sum + (field.attachments?.length ?? 0), 0)
  const [adding, setAdding] = useState<'related' | 'employer'>()
  const explanation = wallet.fields.find((f) => f.label === 'Gap explanation')
  const employment = isEmployment(wallet) || wallet.id === 'work'
  const [more, setMore] = useState(false)
  const [exporting, setExporting] = useState(false)
  return (
    <main className="mobile-content wallet-detail">
      <CardDetailHeader
        card={wallet}
        compact={props.compact}
        focusId={props.focusId}
        onBack={onBack}
        accessory={
          !props.workspace &&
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
      >
        <button
          className="soft-button tw:ml-auto"
          aria-label={t('Add detail')}
          onClick={onAddField}
        >
          <Plus size={16} />
          {t('Detail')}
        </button>
        {!isSubcard && (
          <button
            className="soft-button add-related"
            aria-label={t('Add related card')}
            onClick={() => setAdding('related')}
          >
            <Plus size={16} /> {t('Related')}
          </button>
        )}
        <IconButton label={t('More actions')} onClick={() => setMore(true)}>
          <Ellipsis size={19} />
        </IconButton>
      </CardDetailHeader>
      {props.workspace && wallet.fields.length > 0 && (
        <div className="desk-tabs">
          <button aria-pressed={!filesOpen} onClick={() => setFilesOpen(false)}>
            {t('Details')}
          </button>
          <button aria-pressed={filesOpen} onClick={() => setFilesOpen(true)}>
            <Paperclip size={15} />
            {t('Files (')}
            {fileCount})
          </button>
        </div>
      )}
      {props.workspace && filesOpen ? (
        <section>
          <DocumentList cards={[wallet]} />
          <button className="desk-link" onClick={() => setFileScope('')}>
            <Plus size={16} />
            {fileCount ? t('Manage files') : t('Attach file')}
          </button>
        </section>
      ) : (
        <>
          {props.onOverview && (
            <button className="soft-button tw:w-full tw:mt-3" onClick={props.onOverview}>
              <Layers size={17} /> {t('View card and related details')}
            </button>
          )}
          {props.timelineNote && (
            <div className="wallet-panel tw:mt-3" role="status">
              <div className="tw:py-3">
                <p>{props.timelineNote.message}</p>
                {explanation && props.timelineNote.kind === 'gap' && (
                  <button className="text-action" onClick={() => props.onEditField(explanation)}>
                    {explanation.value ? t('Edit gap explanation') : t('Explain this gap')}
                  </button>
                )}
              </div>
            </div>
          )}
          {visible.length > 0 && (
            <>
              <div className="section-heading">
                <h2 className={props.workspace ? 'tw:sr-only' : undefined}>{t('Details')}</h2>
                {emptyCount > 0 && (
                  <button className="text-action" onClick={() => setGuide(true)}>
                    {visible.length === emptyCount ? t('Fill in details') : t('Continue filling')} ·{' '}
                    {emptyCount}
                  </button>
                )}
              </div>
              {!props.workspace && !!filled.length && (
                <p className="muted tw:mb-2">
                  {selectedCount
                    ? selectedCount + ' selected'
                    : props.tapToEdit
                      ? t('Tap to edit or press and hold to select.')
                      : t('Tap a saved answer to select it for copying.')}
                </p>
              )}
              {!fields.length ? (
                <p className="muted">{t('Empty details are hidden.')}</p>
              ) : (
                <div className="wallet-panel">
                  <DetailRows fields={fields} showSections>
                    {(field) => (
                      <DetailRow
                        copied={props.copiedFields.includes(field.id)}
                        onFiles={() => setFileScope(field.id)}
                        autoHide={props.autoHide}
                        focused={field.id === props.focusId}
                        field={field}
                        tapToEdit={props.tapToEdit && !selectedCount}
                        picked={selectedFields.includes(field.id)}
                        canDelete={
                          canDeleteFields && !requiredFields[wallet.id]?.includes(field.id)
                        }
                        onTransfer={
                          props.destinations.length ? () => setTransfer(field) : undefined
                        }
                        actions={props}
                      />
                    )}
                  </DetailRows>
                </div>
              )}
            </>
          )}
          {!!subcards.length && (
            <>
              <div className="section-heading">
                <h2>{wallet.id === 'work' ? t('Employment records') : t('Related cards')}</h2>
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
              <h2>{t('What do you want to save?')}</h2>
              <p className="muted tw:my-3">{t('Type a detail or paste several, one per line.')}</p>
              <button className="primary-action" onClick={onAddField}>
                <Plus size={17} />
                {t('Add your first detail')}
              </button>
              <button className="text-action" onClick={props.onScan}>
                <ScanLine size={16} />
                {t('Scan a document')}
              </button>
            </div>
          )}
          <DetailAction selecting={selectedCount > 0} onClick={onAllDetails}>
            {t('View all details')}
          </DetailAction>
        </>
      )}
      {!!selectedCount && (
        <SelectionBar
          count={selectedCount}
          onCopy={selectionVisible ? props.onCopy : undefined}
          onReview={props.onReview}
          onClear={props.onClear}
        />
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
            {visible.length > 0 && (emptyCount > 0 || wallet.hideEmpty) && (
              <button
                onClick={() => {
                  props.onUpdate({ hideEmpty: !wallet.hideEmpty })
                  setMore(false)
                }}
              >
                {wallet.hideEmpty ? <Eye size={17} /> : <EyeOff size={17} />}
                {wallet.hideEmpty ? t('Show empty details') : t('Hide empty details')}
              </button>
            )}
            {filled.length > 0 && (
              <button disabled={allPicked} onClick={selectFilled}>
                <ListChecks size={17} /> {t('Select all filled details')}
              </button>
            )}
            {isSubcard && (
              <button
                onClick={() => {
                  setMore(false)
                  setRenaming(true)
                }}
              >
                <Pencil size={16} />
                {t('Rename related card')}
              </button>
            )}
            {!isSubcard && (
              <button onClick={onEditCard}>
                <Pencil size={16} />
                {t('Edit card')}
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
                {t('Add related card')}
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
              {t('View attachments (')}
              {fileCount})
            </button>
            <button
              onClick={() => {
                setMore(false)
                setExporting(true)
              }}
            >
              <FileDown size={17} />
              {t('Save as PDF')}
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
                  {t('Duplicate card')}
                </button>
                <button
                  onClick={() => {
                    setMore(false)
                    props.onArchive()
                  }}
                >
                  <Archive size={17} />
                  {t('Archive card')}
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
                <BriefcaseBusiness size={17} /> {t('Add employer')}
              </button>
            )}
            <button onClick={props.onSchedule}>
              <CalendarClock size={17} />
              {t('Schedule')}
            </button>
            <button onClick={props.onScan}>
              <ScanLine size={17} />
              {t('Scan a document')}
            </button>
            {wallet.id === 'work' && (
              <button onClick={props.onViewEmploymentHistory}>
                <BriefcaseBusiness size={17} />
                {t('Employment history')}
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
                {isSubcard ? t('Delete related card') : t('Move to recycle bin')}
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
