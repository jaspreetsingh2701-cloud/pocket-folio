import { useReveal } from './useReveal'
import { useBackAction } from './useBackAction'
import { ArrowLeft, Eye, EyeOff, Printer } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { ExportSection } from './cardExport'
import { displayValue, isPrivate } from './walletDisplay'

interface Props {
  cards: ExportSection[]
  initialReveal?: boolean
  profileName: string
  onClose: () => void
}

export function MobileProfilePreview({
  cards,
  profileName,
  onClose,
  initialReveal = false,
}: Props) {
  useBackAction(onClose, 'sheet')
  const [revealSensitive, toggleReveal] = useReveal(true, initialReveal)
  const printableCards = cards.filter((card) =>
    card.fields.some((field) => field.value || field.attachments?.length),
  )
  const overlay = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    overlay.current?.focus()
  }, [])
  const hasPrivate = printableCards.some((card) => card.fields.some(isPrivate))
  return (
    <div
      ref={overlay}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      className="profile-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="PDF preview"
    >
      <div className="profile-preview-print">
        <header className="profile-preview-header">
          <div>
            <span>POCKET VAULT</span>
            <h1>{profileName || 'Personal profile'}</h1>
          </div>
          <span className="profile-preview-date">{new Date().toLocaleDateString()}</span>
        </header>
        {printableCards.map((card) => (
          <section className="profile-preview-section" key={card.id}>
            {(printableCards.length > 1 || card.title !== profileName) && <h2>{card.title}</h2>}
            <div className="profile-preview-fields">
              {card.fields
                .filter((field) => field.value || field.attachments?.length)
                .map((field) => (
                  <div className="profile-preview-field" key={field.id}>
                    <span>{field.label}</span>
                    <strong>{displayValue(field, revealSensitive)}</strong>
                    {field.attachments?.map((file) =>
                      (field.sensitive || field.type === 'password') && !revealSensitive ? (
                        <small key={file.id}>Private attachment hidden</small>
                      ) : file.mimeType.startsWith('image/') && file.dataUrl ? (
                        <img
                          className="profile-preview-attachment-image"
                          key={file.id}
                          src={file.dataUrl}
                          alt={`${field.label}: ${file.name}`}
                        />
                      ) : (
                        <small key={file.id}>PDF attachment: {file.name}</small>
                      ),
                    )}
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
      <div className="profile-preview-actions">
        <button type="button" className="profile-preview-close" onClick={onClose}>
          <ArrowLeft size={16} /> Back
        </button>
        {hasPrivate && (
          <button type="button" onClick={toggleReveal}>
            {revealSensitive ? <EyeOff size={15} /> : <Eye size={15} />}
            {revealSensitive ? 'Mask sensitive values' : 'Reveal sensitive values'}
          </button>
        )}
        <button type="button" className="profile-preview-export" onClick={() => window.print()}>
          <Printer size={15} /> Save as PDF / Print
        </button>
      </div>
    </div>
  )
}
