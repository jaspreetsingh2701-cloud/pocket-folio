import { useRef, useState } from 'react'
import {
  Camera,
  Ellipsis,
  Download,
  FileText,
  Image,
  Paperclip,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react'
import { WalletSheet } from './WalletSheet'
import type { WalletAttachment } from './mobileData'

interface Props {
  fieldLabel: string
  attachments: WalletAttachment[]
  onAdd: (file: File) => void
  onDelete: (attachment: WalletAttachment) => void
}

const MAX_FILE_BYTES = 20 * 1024 * 1024
const ACCEPTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/avif',
]

export function MobileAttachments({ fieldLabel, attachments, onAdd, onDelete }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [adding, setAdding] = useState(false)
  const [active, setActive] = useState<WalletAttachment | null>(null)
  const shareAttachment = async (attachment: WalletAttachment) => {
    if (!attachment.dataUrl) return
    try {
      const response = await fetch(attachment.dataUrl)
      const blob = await response.blob()
      const file = new File([blob], attachment.name, {
        type: attachment.mimeType || blob.type || 'application/octet-stream',
      })
      const shareApi = navigator as Navigator & {
        share?: (data: ShareData) => Promise<void>
        canShare?: (data: ShareData) => boolean
      }
      if (shareApi.share && shareApi.canShare?.({ files: [file] }))
        await shareApi.share({ files: [file], title: attachment.name })
      else {
        const link = document.createElement('a')
        link.href = attachment.dataUrl
        link.download = attachment.name
        link.click()
      }
    } catch (shareError) {
      if (!(shareError instanceof DOMException && shareError.name === 'AbortError'))
        setError('Could not share this file. Try downloading it instead.')
    }
  }

  const selectFile = (file?: File) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) setError('Each file must be 20 MB or smaller.')
    else if (!(
      ACCEPTED_TYPES.includes(file.type) ||
      (file.type.startsWith('image/') && file.type !== 'image/svg+xml')
    )) {
      setError('Choose a PDF or supported image (not SVG).')
    } else {
      setError('')
      onAdd(file)
      setAdding(false)
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  const fileRow = (file: WalletAttachment) => {
    const pdf = file.mimeType === 'application/pdf'
    return (
      <li key={file.id}>
        {pdf ? <FileText size={18} /> : <Image size={18} />}
        <button className="file-name" onClick={() => setActive(file)}>
          {file.name}
        </button>
        <button aria-label={'Options for ' + file.name} onClick={() => setActive(file)}>
          <Ellipsis size={18} />
        </button>
      </li>
    )
  }
  return (
    <section className="field-attachments" aria-label={'Attachments for ' + fieldLabel}>
      {!!attachments.length && <ul>{attachments.slice(0, 2).map(fileRow)}</ul>}
      <div className="tw:flex tw:items-center tw:justify-between">
        {attachments.length > 2 && (
          <button onClick={() => setExpanded(true)}>+{attachments.length - 2} more</button>
        )}
        <button onClick={() => setAdding(true)}>
          <Paperclip size={15} />
          Attach
        </button>
      </div>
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
      {error && !adding && <p role="alert">{error}</p>}
      {expanded && (
        <WalletSheet title={fieldLabel + ' attachments'} onClose={() => setExpanded(false)}>
          <ul>{attachments.map(fileRow)}</ul>
          <button className="text-action" onClick={() => setAdding(true)}>
            <Paperclip size={16} />
            Attach
          </button>
        </WalletSheet>
      )}
      {adding && (
        <WalletSheet title="Attach file" onClose={() => setAdding(false)}>
          <div className="wallet-panel action-list">
            <button onClick={() => fileInputRef.current?.click()}>
              <Upload size={17} />
              Choose file
            </button>
            <button onClick={() => cameraInputRef.current?.click()}>
              <Camera size={17} />
              Take picture
            </button>
          </div>
          <small>PDF or image · Up to 20 MB per file</small>
          {error && <p role="alert">{error}</p>}
        </WalletSheet>
      )}
      {active && (
        <WalletSheet title={active.name} onClose={() => setActive(null)}>
          <small>
            {active.mimeType} · {Math.ceil(active.size / 1024)} KB
          </small>
          {active.dataUrl && active.mimeType.startsWith('image/') && (
            <img
              className="tw:w-full tw:max-h-60 tw:object-contain"
              src={active.dataUrl}
              alt={active.name}
            />
          )}
          <div className="wallet-panel action-list tw:mt-3">
            {active.dataUrl && (
              <>
                <a href={active.dataUrl} target="_blank" rel="noreferrer">
                  Preview
                </a>
                <button onClick={() => void shareAttachment(active)}>
                  <Share2 size={16} />
                  Share
                </button>
                <a href={active.dataUrl} download={active.name}>
                  <Download size={16} />
                  Download
                </a>
              </>
            )}
            <button
              className="danger"
              onClick={() => {
                onDelete(active)
                setActive(null)
                setExpanded(false)
              }}
            >
              <Trash2 size={16} />
              Remove attachment
            </button>
          </div>
        </WalletSheet>
      )}
    </section>
  )
}
