import { useLanguage } from '../i18n/language'
import { AttachmentViewer } from './AttachmentViewer'
import { useState } from 'react'
import {
  Share2,
  Check,
  ChevronRight,
  Copy,
  FileDown,
  Layers,
  LockKeyhole,
  Paperclip,
  Pencil,
  Plus,
  X,
} from 'lucide-react'
import { SetLibrary } from './SetLibrary'
import type { Wallet, FormTemplate, WalletField } from './mobileData'
import { PageHeader, IconButton } from './WalletUI'
import { WalletSheet } from './WalletSheet'
import { FieldValue } from './FieldValue'
import { validateValue } from './validateValue'
import { validateDetail } from './timeline'
import { displayValue, isPrivate } from './walletDisplay'
import { MobileProfilePreview } from './MobileProfilePreview'

interface Props {
  forms: FormTemplate[]
  fields: WalletField[]
  initialId?: string
  cards: Wallet[]
  onUse: (id: string) => void
  onChange: (sets: FormTemplate[]) => void
  onClose: () => void
  onEdit: (form?: FormTemplate) => void
  onDelete: (form: FormTemplate) => void
  onCopy: (fields: WalletField[], labels: boolean) => void
  onSaveAnswer: (field: WalletField, file?: File) => Promise<void>
}
function ready(field: WalletField) {
  return !!(field.value.trim() || field.attachments?.length)
}
function formAnswers(form: FormTemplate, fields: WalletField[]) {
  return [
    ...form.fieldIds.flatMap((id) => {
      const field = fields.find((item) => item.id === id)
      if (field) return [field]
      return []
    }),
    ...form.customFields,
  ]
}

export function SmartForms({
  forms,
  fields,
  initialId,
  cards,
  onUse,
  onChange,
  onClose,
  onEdit,
  onDelete,
  onCopy,
  onSaveAnswer,
}: Props) {
  const { t, setTitle } = useLanguage()
  const [id, setId] = useState(initialId)
  const form = forms.find((item) => item.id === id)
  const [preview, setPreview] = useState<number | null>(null)
  const [answer, setAnswer] = useState('')
  const [editing, setEditing] = useState<WalletField | null>(null)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!form)
    return (
      <SetLibrary
        forms={forms}
        fields={fields}
        cards={cards}
        onChange={onChange}
        onDelete={onDelete}
        onClose={onClose}
        onEdit={onEdit}
        onOpen={(item) => {
          onUse(item.id)
          setId(item.id)
        }}
      />
    )
  const answers = formAnswers(form, fields)
  const count = answers.filter(ready).length
  const missing = answers.filter((field) => !ready(field))
  const missingLinks = form.fieldIds.length + form.customFields.length - answers.length
  if (review)
    return (
      <ReviewAnswers
        title={setTitle(form)}
        fields={answers.filter((f) => f.value)}
        onBack={() => setReview(false)}
        onCopy={onCopy}
      />
    )
  return (
    <main className="mobile-content form-overview">
      <PageHeader
        title={setTitle(form)}
        onBack={initialId === form.id ? onClose : () => setId(undefined)}
        action={
          <button className="text-action" onClick={() => setId(undefined)}>
            <Layers size={16} />
            {t('My sets')}
          </button>
        }
      />
      <div className="form-status">
        <span
          className="answer-ring"
          style={{
            background: `conic-gradient(var(--accent) ${(count / Math.max(1, answers.length)) * 100}%,var(--line) 0)`,
          }}
        >
          <Layers size={20} />
        </span>
        <div>
          <strong>
            {count} {t('of')} {answers.length} {t('ready')}
          </strong>
          <small>
            {missing.length === 1
              ? 'Add your ' + missing[0].label.toLowerCase() + ' to finish.'
              : missing.length
                ? t('Tap a missing answer to add it.')
                : missingLinks
                  ? t('Some details are unavailable.')
                  : t('All answers are available.')}
          </small>
        </div>
      </div>
      <div className="wallet-panel action-list">
        {answers.map((field) => (
          <button
            className="answer-row"
            key={field.id}
            onClick={() => {
              setError('')
              setAnswer('')
              setEditing(field)
            }}
          >
            <span className="answer-mark">
              {!ready(field) ? (
                <Plus size={15} />
              ) : isPrivate(field) ? (
                <LockKeyhole size={14} />
              ) : field.attachments?.length ? (
                <Paperclip size={14} />
              ) : (
                <Check size={15} />
              )}
            </span>
            <span className="tw:flex-1 tw:min-w-0">
              <small>{field.label}</small>
              <strong>
                {field.value
                  ? displayValue(field)
                  : (field.attachments?.[0]?.name ?? 'Add ' + field.label.toLowerCase())}
              </strong>
            </span>
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
      {missingLinks > 0 && (
        <p className="muted">{t('Some details are unavailable. Edit this set to replace them.')}</p>
      )}
      <button className="text-action" onClick={() => onEdit(form)}>
        <Pencil size={15} />
        {t('Edit set')}
      </button>
      {answers.some((f) => f.attachments?.length) && (
        <p className="muted tw:mt-2">{t('Files are separate from copied answers.')}</p>
      )}
      <div className="detail-action">
        <button
          className="primary-action"
          onClick={() => setReview(true)}
          disabled={!answers.some((f) => f.value)}
        >
          {t('Review answers')} <ChevronRight size={18} />
        </button>
      </div>
      {editing && (
        <WalletSheet
          title={editing.label}
          onClose={() => {
            setEditing(null)
            setPreview(null)
          }}
        >
          {ready(editing) ? (
            <>
              <p>{displayValue(editing)}</p>
              {!!editing.attachments?.length && (
                <button className="text-action" onClick={() => setPreview(0)}>
                  <Paperclip size={17} />
                  {t('View attachments (')}
                  {editing.attachments.length})
                </button>
              )}
              {preview !== null && editing.attachments?.[preview] && (
                <AttachmentViewer
                  key={editing.attachments[preview].id}
                  file={editing.attachments[preview]}
                  index={preview}
                  count={editing.attachments.length}
                  onNavigate={setPreview}
                  onClose={() => setPreview(null)}
                />
              )}
            </>
          ) : (
            <form
              onSubmit={async (event) => {
                event.preventDefault()
                const value = answer.trim()
                const owner = cards
                  .flatMap((c) => [c, ...(c.subcards ?? [])])
                  .find((c) => c.fields.some((f) => f.id === editing.id))
                const issue =
                  validateValue(value, editing.type, editing.options) ||
                  validateDetail(owner?.fields ?? [], { ...editing, value })
                if (!value || issue) return setError(issue || 'Enter an answer.')
                setBusy(true)
                try {
                  await onSaveAnswer({ ...editing, value })
                  setEditing(null)
                } catch {
                  setError('Could not save. Check the file or answer and try again.')
                } finally {
                  setBusy(false)
                }
              }}
            >
              <FieldValue
                label={editing.label}
                type={editing.type}
                options={editing.options}
                value={answer}
                sensitive={isPrivate(editing)}
                setValue={setAnswer}
              />

              <button className="primary-action tw:mt-4" disabled={busy}>
                {t('Save to vault')}
              </button>
              {error && <p role="alert">{error}</p>}
            </form>
          )}
        </WalletSheet>
      )}
    </main>
  )
}

interface ReviewProps {
  title?: string
  fields: WalletField[]
  onBack: () => void
  onCopy: Props['onCopy']
  onRemove?: (field: WalletField) => void
  onClear?: () => void
}
export function ReviewAnswers({ title, fields, onBack, onCopy, onRemove, onClear }: ReviewProps) {
  const { t } = useLanguage()
  const [ids, setIds] = useState(() => fields.filter((f) => !isPrivate(f)).map((f) => f.id))
  const selected = fields.filter(
    (field) => field.value.trim() && (onRemove || ids.includes(field.id)),
  )
  const [mode, setMode] = useState<'copy' | 'pdf' | 'share' | null>(null)
  const [shareError, setShareError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const sensitive = selected.filter(isPrivate)
  const close = () => {
    setMode(null)
    setConfirmed(false)
  }
  const copy = (labels: boolean) => {
    close()
    onCopy(selected, labels)
  }
  return (
    <main className="mobile-content form-overview">
      <PageHeader
        title={onRemove ? fields.length + ' picked' : t('Review answers')}
        onBack={onBack}
        action={
          onClear ? (
            <button className="text-action" onClick={onClear}>
              {t('Clear')}
            </button>
          ) : (
            <button
              className="text-action"
              onClick={() => setIds(fields.filter((f) => !isPrivate(f)).map((f) => f.id))}
            >
              {t('Reset')}
            </button>
          )
        }
      />
      <p className="muted tw:mb-4">
        {onRemove
          ? t('Remove anything you don’t want to copy.')
          : t('Private answers start unchecked. Tap one to include it.')}
      </p>
      <div className="wallet-panel action-list">
        {fields.map((field) => {
          const checked = ids.includes(field.id)
          return (
            <button
              key={field.id}
              className="answer-row"
              aria-pressed={onRemove ? undefined : checked}
              onClick={() =>
                onRemove
                  ? onRemove(field)
                  : setIds(checked ? ids.filter((id) => id !== field.id) : [...ids, field.id])
              }
            >
              {!onRemove && <span className="answer-mark">{checked && <Check size={15} />}</span>}
              <span className="tw:flex-1">
                <small>{field.label}</small>
                <strong>{displayValue(field)}</strong>
              </span>
              {isPrivate(field) && <LockKeyhole size={15} />}
              {onRemove && <X size={17} />}
            </button>
          )
        })}
      </div>
      <div className="detail-action tw:flex tw:gap-2">
        <button
          className="primary-action"
          disabled={!selected.some((f) => f.value)}
          onClick={() => setMode('copy')}
        >
          <Copy size={17} />
          {t('Copy')} {selected.length} {selected.length === 1 ? t('answer') : t('answers')}
        </button>
        <IconButton
          label={t('Share selected details')}
          disabled={!selected.length}
          onClick={() => {
            setShareError('')
            setMode('share')
          }}
        >
          <Share2 size={19} />
        </IconButton>
        <IconButton
          label={t('Preview PDF')}
          disabled={!selected.length}
          onClick={() => setMode('pdf')}
        >
          <FileDown size={19} />
        </IconButton>
      </div>
      {mode &&
        (sensitive.length && !confirmed ? (
          <WalletSheet title={t('Include private details?')} onClose={close}>
            <p>
              {t('The following answers will be visible in the')}{' '}
              {mode === 'pdf' ? 'PDF' : mode === 'share' ? t('shared text') : t('copied text')}.
            </p>
            {sensitive.map((field) => (
              <p className="data-row" key={field.id}>
                <LockKeyhole size={15} />
                {field.label}
              </p>
            ))}
            <button className="primary-action" onClick={() => setConfirmed(true)}>
              {t('Include and continue')}
            </button>
          </WalletSheet>
        ) : mode === 'share' ? (
          <WalletSheet title={t('Preview shared text')} onClose={close}>
            <p className="muted">
              {t('Only the text below will be shared. Check the recipient before sending.')}
            </p>
            <div className="wallet-panel tw:my-4">
              {selected.map((field) => (
                <div className="data-row" key={field.id}>
                  {field.label}: {field.value}
                </div>
              ))}
            </div>
            <button
              className="primary-action"
              onClick={async () => {
                if (!navigator.share) {
                  copy(true)
                  return
                }
                try {
                  await navigator.share({
                    text: selected.map((f) => f.label + ': ' + f.value).join('\n'),
                  })
                  close()
                } catch (error) {
                  if (!(error instanceof DOMException && error.name === 'AbortError'))
                    setShareError('Sharing is unavailable. Try copying your selection.')
                }
              }}
            >
              {typeof navigator.share === 'function'
                ? t('Choose where to share')
                : t('Copy selected text')}
            </button>
            {shareError && <p role="alert">{shareError}</p>}
          </WalletSheet>
        ) : mode === 'pdf' ? (
          <MobileProfilePreview
            cards={[
              {
                id: 'review',
                title: 'Answers',
                fields: selected.map((f) => ({ ...f, attachments: undefined })),
              },
            ]}
            profileName={title ?? 'Picked details'}
            onClose={close}
            initialReveal={confirmed}
          />
        ) : (
          <WalletSheet title={t('Copy answers')} onClose={close}>
            <p>
              {selected.length} {t('selected · Text only')}
            </p>
            <div className="wallet-panel action-list tw:mt-4">
              <button onClick={() => copy(true)}>{t('With labels')}</button>
              <button onClick={() => copy(false)}>{t('Answers only')}</button>
            </div>
          </WalletSheet>
        ))}
    </main>
  )
}
