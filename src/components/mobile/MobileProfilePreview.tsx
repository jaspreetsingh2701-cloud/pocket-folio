import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Printer } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'

interface Props {
  cards: Wallet[]
  profileName: string
  onClose: () => void
}

function flattenCards(cards: Wallet[]): Wallet[] {
  return cards.flatMap((card) => [card, ...flattenCards(card.subcards ?? [])])
}

function displayValue(field: WalletField, reveal: boolean) {
  if (!field.sensitive || reveal) return field.value || '—'
  return field.value.replace(/[^ ](?=.{4})/g, '•')
}

export function MobileProfilePreview({ cards, profileName, onClose }: Props) {
  const [revealSensitive, setRevealSensitive] = useState(false)
  const printableCards = flattenCards(cards).filter((card) => card.fields.some((field) => field.value || field.attachments?.length))
  return (
    <div className="profile-preview-overlay" role="dialog" aria-modal="true" aria-label="Complete profile preview">
      <div className="profile-preview-print">
        <header className="profile-preview-header">
          <div><span>POCKET FOLIO · PERSONAL PROFILE</span><h1>{profileName || 'Personal profile'}</h1><p>Private information stored in your local encrypted vault</p></div>
          <span className="profile-preview-date">{new Date().toLocaleDateString()}</span>
        </header>
        {printableCards.map((card) => (
          <section className="profile-preview-section" key={card.id}>
            <h2>{card.title}</h2>
            <div className="profile-preview-fields">
              {card.fields.filter((field) => field.value || field.attachments?.length).map((field) => (
                <div className="profile-preview-field" key={field.id}>
                  <span>{field.label}</span><strong>{displayValue(field, revealSensitive)}</strong>
                  {field.attachments?.map((file) => field.sensitive && !revealSensitive
                    ? <small key={file.id}>Sensitive attachment hidden: {file.name}</small>
                    : file.mimeType.startsWith('image/') && file.dataUrl
                      ? <img className="profile-preview-attachment-image" key={file.id} src={file.dataUrl} alt={`${field.label}: ${file.name}`} />
                      : <small key={file.id}>PDF attachment: {file.name}</small>)}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="profile-preview-actions">
        <button type="button" className="profile-preview-close" onClick={onClose}><ArrowLeft size={16} /> Back to settings</button>
        <button type="button" onClick={() => setRevealSensitive((value) => !value)}>{revealSensitive ? <EyeOff size={15} /> : <Eye size={15} />}{revealSensitive ? 'Mask sensitive values' : 'Reveal sensitive values'}</button>
        <button type="button" className="profile-preview-export" onClick={() => window.print()}><Printer size={15} /> Save as PDF / Print</button>
      </div>
    </div>
  )
}
