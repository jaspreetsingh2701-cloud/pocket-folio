import { useLanguage } from '../i18n/language'
import { FileHistoryContext } from './fileHistory'
import { useContext, useEffect, lazy, Suspense, useState, useRef } from 'react'
import { ChevronLeft, ChevronRight, Download, Share2, Trash2, ZoomIn, ZoomOut } from 'lucide-react'
import { IconButton } from './WalletUI'
import { WalletSheet } from './WalletSheet'
import type { WalletAttachment } from './mobileData'
const PdfPreview = lazy(() =>
  import('./PdfPreview').catch(() => ({
    default: () => <p>PDF preview is unavailable. Download the file to open it.</p>,
  })),
)

interface Props {
  file: WalletAttachment
  index: number
  count: number
  onNavigate: (index: number) => void
  onDelete?: () => void
  onClose: () => void
}
export function AttachmentViewer({ file, index, count, onNavigate, onDelete, onClose }: Props) {
  const { t } = useLanguage()
  const remember = useContext(FileHistoryContext)
  useEffect(() => {
    remember?.(file.id)
  }, [file.id, remember])
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const start = useRef<React.Touch | null>(null)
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

  const { name, dataUrl, mimeType } = file
  return (
    <WalletSheet title={name} onClose={onClose}>
      <div className="attachment-preview">
        <div
          className="preview-viewport"
          onTouchStart={(e) => {
            start.current = e.touches.length === 1 ? e.touches[0] : null
          }}
          onTouchEnd={(e) => {
            if (!start.current || zoom !== 1) return
            const end = e.changedTouches[0]
            const dx = end.clientX - start.current.clientX
            const dy = end.clientY - start.current.clientY
            const next = index + (dx < 0 ? 1 : -1)
            if (Math.abs(dx) > 64 && Math.abs(dx) > 2 * Math.abs(dy) && next >= 0 && next < count)
              onNavigate(next)
          }}
        >
          {dataUrl ? (
            <div style={{ width: zoom * 100 + '%' }}>
              {mimeType === 'application/pdf' ? (
                <Suspense fallback={<p>{t('Opening PDF…')}</p>}>
                  <PdfPreview dataUrl={dataUrl} />
                </Suspense>
              ) : (
                <img
                  alt={name}
                  src={dataUrl}
                  onError={() =>
                    setError(
                      'This image cannot be displayed here. Download it to open it on your device.',
                    )
                  }
                />
              )}
            </div>
          ) : (
            <p>{t('File unavailable')}</p>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="tw:flex tw:items-center tw:justify-between tw:my-3">
          <IconButton
            label={t('Previous file')}
            disabled={index === 0}
            onClick={() => onNavigate(index - 1)}
          >
            <ChevronLeft size={17} />
          </IconButton>
          <small>
            {index + 1} {t('of')} {count}
          </small>
          <IconButton
            label={t('Next file')}
            disabled={index + 1 === count}
            onClick={() => onNavigate(index + 1)}
          >
            <ChevronRight size={17} />
          </IconButton>
          <IconButton
            label={t('Zoom out')}
            disabled={zoom <= 1}
            onClick={() => setZoom(zoom - 0.5)}
          >
            <ZoomOut size={17} />
          </IconButton>
          <IconButton label={t('Zoom in')} disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)}>
            <ZoomIn size={17} />
          </IconButton>
        </div>
        <div className="tw:flex tw:gap-2">
          {dataUrl && (
            <>
              <a className="soft-button tw:flex-1" href={dataUrl} download={name}>
                <Download size={16} />
                {t('Download')}
              </a>
              <button className="soft-button tw:flex-1" onClick={() => void shareAttachment(file)}>
                <Share2 size={16} />
                {t('Share')}
              </button>
            </>
          )}
          {onDelete && (
            <IconButton label={t('Remove attachment')} onClick={onDelete}>
              <Trash2 size={17} />
            </IconButton>
          )}
        </div>
      </div>
    </WalletSheet>
  )
}
