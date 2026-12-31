import { Capacitor, registerPlugin } from '@capacitor/core'

import { speechLocales, type Language } from '../i18n/language'
export type SpeechError = 'unavailable' | 'denied' | 'retry'
interface Recognition {
  processLocally: boolean
  lang: string
  start(): void
  abort(): void
  onerror: (event: { error: string }) => void
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onend: () => void
}
interface RecognitionConstructor {
  new (): Recognition
  available(options: { langs: string[]; processLocally: true }): Promise<string>
}
const native = registerPlugin<{
  listen(options: { language: string }): Promise<{ text: string }>
  cancel(): Promise<void>
}>('VaultSpeech')

export function listen(
  language: Language,
  onText: (text: string) => void,
  onError: (error: SpeechError) => void,
) {
  const android = Capacitor.getPlatform() === 'android'
  let recognition: Recognition | undefined
  let finished = false
  function stop() {
    if (finished) return
    finished = true
    clearTimeout(timeout)
    if (android) void native.cancel().catch(() => {})
    else recognition?.abort()
  }
  function fail(reason: SpeechError) {
    if (finished) return
    stop()
    onError(reason)
  }
  function result(text?: string) {
    if (finished) return
    if (!text?.trim()) return fail('retry')
    stop()
    onText(text.trim())
  }
  const timeout = setTimeout(() => fail('retry'), 20000)
  async function start() {
    const lang = speechLocales[language]
    if (android) {
      result((await native.listen({ language: lang })).text)
      return
    }
    const browser = window as Window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const Local = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
    if (!Local?.available || !('processLocally' in Local.prototype)) return fail('unavailable')
    // Never fall back to the default network recognizer or download a model silently.
    for (const locale of language === 'en' ? [lang, 'en-US'] : [lang]) {
      const status = await Local.available({ langs: [locale], processLocally: true })
      if (finished) return
      if (status !== 'available') continue
      recognition = new Local()
      recognition.lang = locale
      recognition.processLocally = true
      if (!recognition.processLocally) return fail('unavailable')
      recognition.onresult = (event) => result(event.results[0]?.[0]?.transcript)
      recognition.onend = () => fail('retry')
      recognition.onerror = ({ error }) =>
        fail(
          error === 'not-allowed' || error === 'service-not-allowed'
            ? 'denied'
            : error === 'no-speech'
              ? 'retry'
              : 'unavailable',
        )
      recognition.start()
      return
    }
    fail('unavailable')
  }
  void start().catch((error) =>
    fail(
      error?.code === 'denied' || error?.name === 'NotAllowedError'
        ? 'denied'
        : error?.code === 'retry'
          ? 'retry'
          : 'unavailable',
    ),
  )
  return stop
}
