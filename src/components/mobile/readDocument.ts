import { createWorker, OEM } from 'tesseract.js'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import language from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'

// Ship all OCR resources with the app. Only the local worker receives the photo.
export async function readDocument(image: File, signal: AbortSignal) {
  signal.throwIfAborted()
  const langPath = new URL('.', new URL(language, document.baseURI)).href
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath,
    corePath,
    langPath,
    cacheMethod: 'none',
    workerBlobURL: false,
  })
  const stop = () => void worker.terminate()
  signal.addEventListener('abort', stop, { once: true })
  try {
    signal.throwIfAborted()
    const result = await worker.recognize(image)
    return result.data.text.trim()
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
