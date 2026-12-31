import { templateLabel } from '../i18n/templateLabel'
import { useLanguage } from '../i18n/language'
import {
  FolderInput,
  MapPin,
  Star,
  ArrowDown,
  ArrowUp,
  Ellipsis,
  Paperclip,
  Settings2,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Wallet, WalletField } from './mobileData'
import { useReveal } from './useReveal'
import { IconButton } from './WalletUI'
import { displayValue, valueDirection } from './walletDisplay'
import { FieldValue } from './FieldValue'
import { validateValue } from './validateValue'
import { isLocation, mapsUrl } from './schedule'
import { validateDetail } from './timeline'
import { WalletSheet } from './WalletSheet'
interface FieldProps {
  field: WalletField
  tapToEdit: boolean
  picked: boolean
  copied: boolean
  autoHide: boolean
  focused: boolean
  canDelete: boolean
  actions: {
    onToggle: (field: WalletField) => void
    onFavourite: (field: WalletField) => void
    onMoveField: (field: WalletField, direction: -1 | 1) => void
    onDeleteField: (field: WalletField) => void
    onEditField: (field: WalletField) => void
    onSaveValue: (field: WalletField) => void
    onCheckTimeline: (field: WalletField) => string | undefined
    wallet: Pick<Wallet, 'fields' | 'templateName'>
  }
  onTransfer?: () => void
  onFiles: () => void
}

export function DetailRow({
  onTransfer,
  onFiles,
  field,
  tapToEdit,
  picked,
  copied,
  canDelete,
  actions,
  autoHide,
  focused,
}: FieldProps) {
  const { t, hi, preferences } = useLanguage()
  const hold = useRef<number | undefined>(undefined)
  const held = useRef(false)
  const cancelHold = () => window.clearTimeout(hold.current)
  useEffect(() => () => cancelHold(), [])
  const [revealed, toggleReveal] = useReveal(autoHide)
  const [tools, setTools] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const startEditing = () => {
    setError('')
    setDraft(draft ?? field.value)
    setTools(false)
  }
  const { expiresOn } = field
  const label = templateLabel(actions.wallet, field.label, preferences.app)
  const count = field.attachments?.length ?? 0
  const dateHint =
    draft !== null && draft !== field.value && actions.onCheckTimeline({ ...field, value: draft })
  const menu = (
    <IconButton
      label={hi ? label + ' के विकल्प' : t('Manage') + ' ' + label}
      aria-haspopup="dialog"
      onClick={() => setTools(true)}
    >
      <Ellipsis size={18} />
    </IconButton>
  )
  const expiry = expiresOn ? new Date(expiresOn + 'T00:00:00') : null
  return (
    <div className={focused ? 'focused-detail' : undefined}>
      {draft !== null ? (
        <form
          className="tw:py-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            const value = draft.trim()
            const message =
              validateValue(value, field.type, field.options) ||
              validateDetail(actions.wallet.fields, { ...field, value })
            if (message) {
              setError(message)
              return
            }
            actions.onSaveValue({ ...field, value })
            setDraft(null)
          }}
        >
          <div className="tw:flex tw:flex-wrap tw:justify-end tw:items-end tw:gap-1">
            <div className="tw:min-w-0 tw:grow tw:basis-48">
              <FieldValue
                autoFocus
                label={label}
                value={draft}
                setValue={setDraft}
                type={field.type}
                options={field.options}
                sensitive={field.sensitive}
              />
            </div>
            <div className="tw:flex tw:gap-1">
              <IconButton type="submit" label={hi ? label + ' सहेजें' : t('Save') + ' ' + label}>
                <Check size={18} />
              </IconButton>
              <IconButton label={t('Cancel edit')} onClick={() => setDraft(null)}>
                <X size={18} />
              </IconButton>
              {menu}
            </div>
          </div>
          {dateHint && !error && (
            <p className="muted tw:mt-2" role="status">
              {dateHint}
            </p>
          )}
          {error && (
            <p role="alert" className="field-validation-error">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="data-row detail-answer" data-selected={picked} data-copied={copied}>
          <button
            className="tw:flex-1 tw:min-w-0 tw:text-left"
            aria-pressed={field.value && !tapToEdit ? picked : undefined}
            onPointerDown={(event) => {
              held.current = false
              if (!field.value || event.button !== 0) return
              hold.current = window.setTimeout(() => {
                held.current = true
                if (!picked) actions.onToggle(field)
              }, 500)
            }}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onPointerUp={cancelHold}
            onContextMenu={(event) => event.preventDefault()}
            onClick={(event) => {
              if (held.current && event.detail) return
              if (field.value && !tapToEdit) actions.onToggle(field)
              else startEditing()
            }}
          >
            <small className="tw:flex tw:items-center tw:gap-1">
              {(picked || copied) && <Check size={14} aria-hidden="true" />}
              {field.favourite && <Star size={13} fill="currentColor" />}
              {label}
            </small>
            <span className="field-text" dir={field.value ? valueDirection(field.type) : undefined}>
              {field.value ? displayValue(field, revealed) : t('Tap to fill')}
            </span>
            {expiry && (
              <small className="tw:block">
                {expiry.getTime() < new Date().setHours(0, 0, 0, 0) ? t('Expired') : t('Expires')}{' '}
                {expiry.toLocaleDateString()}
              </small>
            )}
          </button>
          {count > 0 && (
            <button
              className="file-count"
              aria-label={label + ' attachments, ' + count}
              onClick={onFiles}
            >
              <Paperclip size={15} />
              {count}
            </button>
          )}
          {field.value && (field.sensitive || field.type === 'password') && (
            <IconButton label={`${revealed ? 'Hide' : 'Reveal'} ${label}`} onClick={toggleReveal}>
              {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
            </IconButton>
          )}
          {menu}
        </div>
      )}
      {tools && (
        <WalletSheet title={label} onClose={() => setTools(false)}>
          <div className="wallet-panel action-list">
            {isLocation(field) && (
              <a href={mapsUrl(field.value)} target="_blank" rel="noopener noreferrer">
                <MapPin size={17} /> {t('Open in Google Maps')}
              </a>
            )}
            {field.value && draft === null && (
              <button
                onClick={() => {
                  setTools(false)
                  actions.onToggle(field)
                }}
              >
                <Check size={17} />
                {picked ? t('Deselect answer') : t('Select for copying')}
              </button>
            )}
            {canDelete && onTransfer && draft === null && (
              <button
                onClick={() => {
                  setTools(false)
                  onTransfer()
                }}
              >
                <FolderInput size={17} /> {t('Move to another card')}
              </button>
            )}
            <button onClick={startEditing}>
              <Pencil size={17} />
              {t('Edit value')}
            </button>
            <button
              onClick={() =>
                actions.onEditField(draft === null ? field : { ...field, value: draft })
              }
            >
              <Settings2 size={17} />
              {t('Edit detail settings')}
            </button>
            <button
              onClick={() => {
                setTools(false)
                onFiles()
              }}
            >
              <Paperclip size={17} />
              {t('Attachments')} {count || ''}
            </button>
            <button
              onClick={() => {
                setTools(false)
                actions.onFavourite(field)
              }}
            >
              <Star size={17} fill={field.favourite ? 'currentColor' : 'none'} />
              {field.favourite ? t('Remove from favourites') : t('Add to favourites')}
            </button>
          </div>
          <div className="tw:flex tw:gap-2 tw:mt-4">
            <IconButton label={`Move ${label} up`} onClick={() => actions.onMoveField(field, -1)}>
              <ArrowUp size={17} />
            </IconButton>
            <IconButton label={`Move ${label} down`} onClick={() => actions.onMoveField(field, 1)}>
              <ArrowDown size={17} />
            </IconButton>
            {canDelete && (
              <IconButton
                className="wallet-icon-button tw:ml-auto danger"
                label={`Delete ${label}`}
                onClick={() => actions.onDeleteField(field)}
              >
                <Trash2 size={16} />
              </IconButton>
            )}
          </div>
        </WalletSheet>
      )}
    </div>
  )
}
