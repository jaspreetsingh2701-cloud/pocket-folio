import { useRef, useState } from 'react'
import { Download, FileText, Paperclip, Trash2, Upload } from 'lucide-react'
import type { WalletAttachment } from './mobileData'

interface Props {
  attachments: WalletAttachment[]
  onAdd: (file: File) => void
  onDelete: (attachment: WalletAttachment) => void
}

const MAX_FILE_BYTES = 10 * 1024 * 1024

export function MobileAttachments({ attachments, onAdd, onDelete }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const selectFile = (file?: File) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setError('Each attachment must be 10 MB or smaller.')
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setError('')
    onAdd(file)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <section className="mobile-attachments" aria-labelledby="attachments-heading">
      <div className="mobile-attachments-heading">
        <div><Paperclip size={16} /><h2 id="attachments-heading">Documents</h2><span>{attachments.length}</span></div>
        <button type="button" onClick={() => inputRef.current?.click()}><Upload size={14} /> Add file</button>
        <input ref={inputRef} type="file" onChange={(event) => selectFile(event.target.files?.[0])} hidden />
      </div>
      {error && <p className="mobile-attachment-error" role="alert">{error}</p>}
      {attachments.length ? <ul>{attachments.map((attachment) => (
        <li key={attachment.id}>
          <FileText size={17} />
          <span><strong>{attachment.name}</strong><small>{(attachment.size / 1024).toFixed(0)} KB</small></span>
          <a href={attachment.dataUrl} download={attachment.name} aria-label={`Download ${attachment.name}`}><Download size={15} /></a>
          <button type="button" onClick={() => onDelete(attachment)} aria-label={`Delete ${attachment.name}`}><Trash2 size={15} /></button>
        </li>
      ))}</ul> : <p className="mobile-attachments-empty">Attach a document to keep it with this card. Files are encrypted with your vault.</p>}
      <small className="mobile-attachments-note">Maximum 10 MB per file. Attachments are included in encrypted vault backups.</small>
    </section>
  )
}
