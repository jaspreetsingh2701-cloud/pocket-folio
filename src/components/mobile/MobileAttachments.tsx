import { useLanguage } from '../i18n/language'
import { useRef, useState } from 'react'
import { Camera, Upload, FileText, Image, ChevronRight } from 'lucide-react'
import type { WalletAttachment, WalletField } from './mobileData'
import { WalletSheet } from './WalletSheet'
import { WalletPicker } from './WalletPicker'
import { AttachmentViewer } from './AttachmentViewer'

interface Props {
  fields: WalletField[]
  onClose: () => void
  onAdd: (field: WalletField, file: File) => Promise<void>
  onDelete: (field: WalletField, file: WalletAttachment) => void
}

export function MobileAttachments({ fields, onClose, onAdd, onDelete }: Props) {
  const { t } = useLanguage()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [targetId, setTargetId] = useState(fields[0].id)
  const [active, setActive] = useState<string>()
  const target = fields.find((field) => field.id === targetId) ?? fields[0]
  const entries = fields.flatMap((field) =>
    (field.attachments ?? []).map((file) => ({ field, file })),
  )
  const index = entries.findIndex(({ file }) => file.id === active)
  const selectFile = async (file?: File) => {
    if (!file || busy) return
    setError('')
    setBusy(true)
    try {
      await onAdd(target, file)
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Could not read the file. Choose another one.',
      )
    } finally {
      setBusy(false)
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  return (
    <WalletSheet
      title={fields.length === 1 ? target.label + ' attachments' : t('Attachments')}
      onClose={onClose}
    >
      {entries.length > 0 ? (
        <div className="wallet-panel action-list">
          {entries.map(({ file, field }) => {
            const pdf = file.mimeType === 'application/pdf'
            return (
              <button
                key={file.id}
                onClick={() => setActive(file.id)}
                aria-label={'Preview ' + file.name}
              >
                {pdf ? <FileText size={20} /> : <Image size={20} />}
                <span className="tw:min-w-0 tw:flex-1">
                  <span className="tw:block tw:truncate">{file.name}</span>
                  <small>
                    {field.label} · {pdf ? 'PDF' : file.mimeType.split('/')[1]?.toUpperCase()} ·{' '}
                    {Math.ceil(file.size / 1024)} KB
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            )
          })}
        </div>
      ) : (
        <p className="muted">{t('No files attached yet.')}</p>
      )}
      <div className="tw:grid tw:gap-3 tw:mt-5">
        {fields.length > 1 && (
          <WalletPicker
            label={t('Attach to')}
            options={fields.map(({ id, label }) => ({ label, value: id }))}
            value={target.id}
            onChange={setTargetId}
          />
        )}
        <div className="tw:flex tw:gap-2">
          <button
            disabled={busy}
            className="soft-button tw:flex-1"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            {t('Choose file')}
          </button>
          <button
            disabled={busy}
            className="soft-button tw:flex-1"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera size={16} />
            {t('Take picture')}
          </button>
        </div>
        <small>{t('PDF or image · Up to 20 MB per file')}</small>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => selectFile(e.target.files?.[0])}
          hidden
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => selectFile(e.target.files?.[0])}
          hidden
        />

        {error && <p role="alert">{error}</p>}
      </div>
      {index >= 0 && (
        <AttachmentViewer
          key={active}
          file={entries[index].file}
          index={index}
          count={entries.length}
          onNavigate={(i) => setActive(entries[i].file.id)}
          onClose={() => setActive(undefined)}
          onDelete={() => onDelete(entries[index].field, entries[index].file)}
        />
      )}
    </WalletSheet>
  )
}
