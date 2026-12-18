import { useRef, useState } from 'react'
import { Camera, ChevronDown, Download, FileText, Image, Paperclip, Share2, Trash2, Upload } from 'lucide-react'
import type { WalletAttachment } from './mobileData'

interface Props {
  fieldLabel: string
  attachments: WalletAttachment[]
  onAdd: (file: File) => void
  onDelete: (attachment: WalletAttachment) => void
}

const MAX_FILE_BYTES = 20 * 1024 * 1024
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif']

export function MobileAttachments({ fieldLabel, attachments, onAdd, onDelete }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(attachments.length > 0)
  const shareAttachment = async (attachment: WalletAttachment) => {
    if (!attachment.dataUrl) return
    try {
      const response = await fetch(attachment.dataUrl)
      const blob = await response.blob()
      const file = new File([blob], attachment.name, { type: attachment.mimeType || blob.type || 'application/octet-stream' })
      const shareApi = navigator as Navigator & { share?: (data: ShareData) => Promise<void>; canShare?: (data: ShareData) => boolean }
      if (shareApi.share && shareApi.canShare?.({ files: [file] })) await shareApi.share({ files: [file], title: attachment.name })
      else {
        const link = document.createElement('a')
        link.href = attachment.dataUrl
        link.download = attachment.name
        link.click()
      }
    } catch (shareError) {
      if (!(shareError instanceof DOMException && shareError.name === 'AbortError')) setError('Could not share this file. Try downloading it instead.')
    }
  }

  const selectFile = (file?: File) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) setError('Each file must be 20 MB or smaller.')
    else if (!(ACCEPTED_TYPES.includes(file.type) || (file.type.startsWith('image/') && file.type !== 'image/svg+xml'))) {
      setError('Choose a PDF or supported image (not SVG).')
    } else {
      setError('')
      onAdd(file)
      setExpanded(true)
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  return (
    <section className="field-attachments" aria-label={`Attachments for ${fieldLabel}`}>
      <button type="button" className="field-attachments-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
        <Paperclip size={13} /> {attachments.length ? `${attachments.length} attached ${attachments.length === 1 ? 'file' : 'files'}` : 'Attach a document or picture'} <ChevronDown size={13} />
      </button>
      {expanded && <>
        <div className="field-attachments-actions">
          <button type="button" onClick={() => fileInputRef.current?.click()}><Upload size={13} /> Choose file</button>
          <button type="button" onClick={() => cameraInputRef.current?.click()}><Camera size={13} /> Take picture</button>
          <input ref={fileInputRef} type="file" accept="application/pdf,image/*" onChange={(event) => selectFile(event.target.files?.[0])} hidden />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={(event) => selectFile(event.target.files?.[0])} hidden />
        </div>
        {error && <p className="mobile-attachment-error" role="alert">{error}</p>}
        {attachments.length > 0 && <ul>{attachments.map((attachment) => (
          <li key={attachment.id}>
            {attachment.mimeType === 'application/pdf' ? <FileText size={15} /> : <Image size={15} />}
            <span><strong>{attachment.name}</strong><small>{attachment.mimeType === 'application/pdf' ? 'PDF' : attachment.mimeType.startsWith('image/') ? attachment.mimeType.slice(6).toUpperCase() : attachment.mimeType || 'Unknown type'} · {(attachment.size / (1024 * 1024)).toFixed(2)} MB · {attachment.createdAt ? new Date(attachment.createdAt).toLocaleDateString() : 'Date unavailable'}</small></span>
            {attachment.dataUrl && <a href={attachment.dataUrl} target="_blank" rel="noreferrer" aria-label={`Preview ${attachment.name}`}>Preview</a>}
            {attachment.dataUrl && <button type="button" onClick={() => void shareAttachment(attachment)} aria-label={`Share ${attachment.name}`}><Share2 size={14} /></button>}
            {attachment.dataUrl && <a href={attachment.dataUrl} download={attachment.name} aria-label={`Download ${attachment.name}`}><Download size={14} /></a>}
            <button type="button" onClick={() => onDelete(attachment)} aria-label={`Delete ${attachment.name}`}><Trash2 size={14} /></button>
          </li>
        ))}</ul>}
        <small className="field-attachments-note">PDF or image · Up to 20 MB per file · Encrypted with your vault</small>
      </>}
    </section>
  )
}
