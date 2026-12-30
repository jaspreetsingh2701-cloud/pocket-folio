import { useLanguage } from '../i18n/language'
import { useEffect, useState, useRef } from 'react'
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc = workerUrl

export default function PdfPreview({ dataUrl }: { dataUrl: string }) {
  const { t } = useLanguage()
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [page, setPage] = useState(1)
  const [failed, setFailed] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let disposed = false
    let task: ReturnType<typeof getDocument> | undefined
    async function openDocument() {
      task = getDocument({ data: atob(dataUrl.split(',')[1]) })
      task.onPassword = () => {
        if (!disposed) setFailed(true)
      }
      return task.promise
    }
    openDocument()
      .then((doc) => {
        if (!disposed) setPdf(doc)
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })
    return () => {
      disposed = true
      void task?.destroy()
    }
  }, [dataUrl])
  useEffect(() => {
    if (!pdf) return
    let disposed = false
    let render: RenderTask | undefined
    pdf
      .getPage(page)
      .then((p) => {
        const output = canvas.current
        if (disposed || !output) return
        const bounds = p.getViewport({ scale: 1 })
        const viewport = p.getViewport({
          scale: Math.min(1600 / bounds.width, 2200 / bounds.height),
        })
        output.width = viewport.width
        output.height = viewport.height
        render = p.render({ canvas: output, viewport })
        return render.promise
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })
    return () => {
      disposed = true
      render?.cancel()
    }
  }, [pdf, page])
  if (failed)
    return <p>{t('Unable to preview this PDF. Download it to open it on your device.')}</p>
  return (
    <>
      {pdf && pdf.numPages > 1 && (
        <div className="tw:flex tw:items-center tw:gap-2 tw:mb-2">
          <button className="text-action" disabled={page === 1} onClick={() => setPage(page - 1)}>
            {t('Previous')}
          </button>
          <small>
            {t('Page')} {page} / {pdf.numPages}
          </small>
          <button
            className="text-action"
            disabled={page === pdf.numPages}
            onClick={() => setPage(page + 1)}
          >
            {t('Next')}
          </button>
        </div>
      )}
      <canvas ref={canvas} className="tw:w-full" aria-label={'PDF page ' + page} />
    </>
  )
}
