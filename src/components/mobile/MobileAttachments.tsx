import { useRef, useState } from 'react'
import { Camera, Download, FileText, Image, Paperclip, Trash2, Upload } from 'lucide-react'
import type { WalletAttachment } from './mobileData'

interface Props {
  fieldLabel: string
  attachments: WalletAttachment[]
  onAdd: (file: File) => void
  onDelete: (attachment: WalletAttachment) => void
}

const MAX_FILE_BYTES = 20 * 1024 * 1024
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']

export function MobileAttachments({ fieldLabel, attachments, onAdd, onDelete }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const selectFile = (file?: File) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setError('Each file must be 20 MB or smaller.')
    } else if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Choose a PDF or supported image (JPG, PNG, WebP or HEIC).')
    } else {
      setError('')
      onAdd(file)
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (cameraInputRef.current) cameraInputRef.current.value = ''
  }

  return (
    <section className="field-attachments" aria-label={`Attachments for ${fieldLabel}`}>
      <div className="field-attachments-actions">
        <button type="button" onClick={() => fileInputRef.current?.click()}><Paperclip size={13} /> Attach file</button>
        <button type="button" onClick={() => cameraInputRef.current?.click()}><Camera size={13} /> Take picture</button>
        <input ref={fileInputRef} type="file" accept="application/pdf,image/*" onChange={(event) => selectFile(event.target.files?.[0])} hidden />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={(event) => selectFile(event.target.files?.[0])} hidden />
      </div>
      {error && <p className="mobile-attachment-error" role="alert">{error}</p>}
      {attachments.length > 0 && <ul>{attachments.map((attachment) => (
        <li key={attachment.id}>
          {attachment.mimeType === 'application/pdf' ? <FileText size={15} /> : <Image size={15} />}
          <span><strong>{attachment.name}</strong><small>{(attachment.size / (1024 * 1024)).toFixed(2)} MB</small></span>
          {attachment.dataUrl && <a href={attachment.dataUrl} target="_blank" rel="noreferrer" aria-label={`Preview ${attachment.name}`}>Preview</a>}
          {attachment.dataUrl && <a href={attachment.dataUrl} download={attachment.name} aria-label={`Download ${attachment.name}`}><Download size={14} /></a>}
          <button type="button" onClick={() => onDelete(attachment)} aria-label={`Delete ${attachment.name}`}><Trash2 size={14} /></button>
        </li>
      ))}</ul>}
      <small className="field-attachments-note">PDF or image · Up to 20 MB per file · Encrypted with your vault</small>
    </section>
  )
}
