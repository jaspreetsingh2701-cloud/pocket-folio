import { printPreview } from './printPreview'
import { useLanguage } from '../i18n/language'
import { useReveal } from './useReveal'
import { useBackAction } from './useBackAction'
import { ArrowLeft, Eye, EyeOff, Printer } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ExportSection } from './cardExport'
import { valueDirection, displayValue, isPrivate } from './walletDisplay'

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
  const { t } = useLanguage()
  useBackAction(onClose, 'sheet')
  const [revealSensitive, toggleReveal] = useReveal(true, initialReveal)
  const printableCards = cards.filter((card) =>
    card.fields.some((field) => field.value || field.attachments?.length),
  )
  const content = useRef<HTMLDivElement>(null)
  const [printing, setPrinting] = useState(false)
  const [failed, setFailed] = useState(false)
  async function print() {
    if (!content.current || printing) return
    setFailed(false)
    setPrinting(true)
    try {
      await printPreview(content.current)
    } catch {
      setFailed(true)
    } finally {
      setPrinting(false)
    }
  }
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
      aria-label={t('PDF preview')}
    >
      <div ref={content} className="profile-preview-print">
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
                    <strong dir={valueDirection(field.type)}>
                      {displayValue(field, revealSensitive)}
                    </strong>
                    {field.attachments?.map((file) =>
                      (field.sensitive || field.type === 'password') && !revealSensitive ? (
                        <small key={file.id}>{t('Private attachment hidden')}</small>
                      ) : file.mimeType.startsWith('image/') && file.dataUrl ? (
                        <img
                          className="profile-preview-attachment-image"
                          key={file.id}
                          src={file.dataUrl}
                          alt={`${field.label}: ${file.name}`}
                        />
                      ) : (
                        <small key={file.id}>
                          {t('PDF attachment:')} {file.name}
                        </small>
                      ),
                    )}
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
      <div className="profile-preview-actions">
        <small className="tw:basis-full">{t('Anyone with the PDF can read these details.')}</small>
        {failed && (
          <p role="alert">{t('Printing unavailable. Check your print service and try again.')}</p>
        )}
        <button type="button" className="profile-preview-close" onClick={onClose}>
          <ArrowLeft size={16} /> {t('Back')}
        </button>
        {hasPrivate && (
          <button type="button" onClick={toggleReveal}>
            {revealSensitive ? <EyeOff size={15} /> : <Eye size={15} />}
            {revealSensitive ? t('Mask sensitive values') : t('Reveal sensitive values')}
          </button>
        )}
        <button
          type="button"
          className="profile-preview-export"
          disabled={printing || !printableCards.length}
          onClick={print}
        >
          <Printer size={15} /> {t('Save as PDF / Print')}
        </button>
      </div>
    </div>
  )
}
