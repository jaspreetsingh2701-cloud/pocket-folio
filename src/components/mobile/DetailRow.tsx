import {
  Star,
  ArrowDown,
  ArrowUp,
  Ellipsis,
  Paperclip,
  Settings2,
  Check,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import type { WalletField } from './mobileData'
import { useReveal } from './useReveal'
import { IconButton } from './WalletUI'
import { displayValue } from './walletDisplay'
import { FieldValue } from './FieldValue'
import { validateValue } from './validateValue'
import { WalletSheet } from './WalletSheet'
interface FieldProps {
  field: WalletField
  picked: boolean
  autoHide: boolean
  focused: boolean
  canDelete: boolean
  actions: {
    onToggle: (field: WalletField) => void
    onFavourite: (field: WalletField) => void
    onCopyField: (field: WalletField) => void
    onMoveField: (field: WalletField, direction: -1 | 1) => void
    onDeleteField: (field: WalletField) => void
    onEditField: (field: WalletField) => void
    onSaveValue: (field: WalletField) => void
  }
  onFiles: () => void
}

export function DetailRow({
  onFiles,
  field,
  picked,
  canDelete,
  actions,
  autoHide,
  focused,
}: FieldProps) {
  const [revealed, toggleReveal] = useReveal(autoHide)
  const [tools, setTools] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const startEditing = () => {
    setError('')
    setDraft(draft ?? field.value)
    setTools(false)
  }
  const { label, expiresOn } = field
  const count = field.attachments?.length ?? 0
  const menu = (
    <IconButton label={'Manage ' + label} aria-haspopup="dialog" onClick={() => setTools(true)}>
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
            const message = validateValue(value, field.type, field.options)
            if (message) {
              setError(message)
              return
            }
            actions.onSaveValue({ ...field, value })
            setDraft(null)
          }}
        >
          <div className="tw:flex tw:items-end tw:gap-1">
            <div className="tw:min-w-0 tw:flex-1">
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
            <IconButton type="submit" label={'Save ' + label}>
              <Check size={18} />
            </IconButton>
            <IconButton label="Cancel edit" onClick={() => setDraft(null)}>
              <X size={18} />
            </IconButton>
            {menu}
          </div>
          {error && (
            <p role="alert" className="field-validation-error">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="data-row">
          <button
            className="tw:flex-1 tw:min-w-0 tw:text-left"
            aria-pressed={picked}
            onClick={() => (field.value ? actions.onToggle(field) : startEditing())}
          >
            <small className="tw:flex tw:items-center tw:gap-1">
              {picked && <Check size={14} />}
              {field.favourite && <Star size={13} fill="currentColor" />}
              {label}
            </small>
            <span className="field-text">
              {field.value ? displayValue(field, revealed) : 'Tap to fill'}
            </span>
            {expiry && (
              <small className="tw:block">
                {expiry.getTime() < new Date().setHours(0, 0, 0, 0) ? 'Expired' : 'Expires'}{' '}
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
          {field.value && (
            <IconButton
              label={`Copy ${label}`}
              disabled={!field.value}
              onClick={() => actions.onCopyField(field)}
            >
              <Copy size={18} />
            </IconButton>
          )}
          {menu}
        </div>
      )}
      {tools && (
        <WalletSheet title={label} onClose={() => setTools(false)}>
          <div className="wallet-panel action-list">
            <button onClick={startEditing}>
              <Pencil size={17} />
              Edit value
            </button>
            <button
              onClick={() =>
                actions.onEditField(draft === null ? field : { ...field, value: draft })
              }
            >
              <Settings2 size={17} />
              Edit field settings
            </button>
            <button
              onClick={() => {
                setTools(false)
                onFiles()
              }}
            >
              <Paperclip size={17} />
              Attachments {count || ''}
            </button>
          </div>
          <div className="tw:flex tw:justify-between tw:mt-4">
            <IconButton
              label={field.favourite ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={!!field.favourite}
              onClick={() => actions.onFavourite(field)}
            >
              <Star size={17} fill={field.favourite ? 'currentColor' : 'none'} />
            </IconButton>
            <IconButton label={`Move ${label} up`} onClick={() => actions.onMoveField(field, -1)}>
              <ArrowUp size={17} />
            </IconButton>
            <IconButton label={`Move ${label} down`} onClick={() => actions.onMoveField(field, 1)}>
              <ArrowDown size={17} />
            </IconButton>
            {canDelete && (
              <IconButton label={`Delete ${label}`} onClick={() => actions.onDeleteField(field)}>
                <Trash2 size={16} />
              </IconButton>
            )}
          </div>
        </WalletSheet>
      )}
    </div>
  )
}
