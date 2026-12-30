import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Mic, MicOff, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { WalletSheet } from '../mobile/WalletSheet'
import { LanguageChoice } from '../i18n/LanguageButton'
import { useLanguage, type Language } from '../i18n/language'
import { listen, type SpeechError } from './speech'

const heights = [9, 15, 25, 14, 31, 49, 22, 38, 56, 30, 18, 40, 25, 12]
function Wave({ reverse = false }: { reverse?: boolean }) {
  return (
    <span aria-hidden>
      {heights.map((height, index) => (
        <i
          key={index}
          style={{
            height: reverse ? heights[heights.length - 1 - index] : height,
            animationDelay: -index * 0.17 + 's',
          }}
        />
      ))}
    </span>
  )
}

export function VoiceButton({
  onSearch,
  onType,
}: {
  onSearch: (text: string) => void
  onType: () => void
}) {
  const { preferences, update, t } = useLanguage()
  const [state, setState] = useState<'closed' | 'listening' | 'review' | SpeechError>('closed')
  const [text, setText] = useState('')
  const stop = useRef<() => void>(undefined)
  function close() {
    stop.current?.()
    setText('')
    setState('closed')
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) close()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', close)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', close)
      stop.current?.()
    }
  }, [])
  function start(language: Language) {
    stop.current?.()
    if (language !== preferences.speech) update({ ...preferences, speech: language })
    setState('listening')
    setText('')
    stop.current = listen(
      language,
      (phrase) => {
        setText(phrase)
        setState('review')
      },
      setState,
    )
  }
  const title = t('Voice search')
  const failed = state === 'denied' || state === 'retry' || state === 'unavailable'
  return (
    <>
      <button
        type="button"
        className="voice-button"
        aria-label={title}
        title={title}
        onClick={() => start(preferences.speech)}
      >
        <Mic size={20} />
      </button>
      {state !== 'closed' && (
        <WalletSheet title={title} onClose={close}>
          <div className="voice-sheet">
            <LanguageChoice
              label={t('Voice search language', 'बोलकर खोजने की भाषा')}
              value={preferences.speech}
              onChange={start}
            />
            {failed ? (
              <div role="status">
                <MicOff size={28} className="tw:mx-auto tw:my-3" />
                <h3>
                  {state === 'denied'
                    ? t('Microphone access denied', 'माइक्रोफ़ोन की अनुमति नहीं मिली')
                    : state === 'retry'
                      ? t('No speech detected', 'आवाज़ नहीं सुनाई दी')
                      : t('Voice unavailable', 'अभी बोलकर नहीं खोज सकते')}
                </h3>
                <p className="muted tw:mt-2">
                  {state === 'denied'
                    ? t(
                        'Allow microphone access in device or browser settings, or type instead.',
                        'डिवाइस या ब्राउज़र की सेटिंग में माइक्रोफ़ोन की अनुमति दें या टाइप करें।',
                      )
                    : state === 'retry'
                      ? t('Try again or type your search.', 'फिर कोशिश करें या टाइप करें।')
                      : t(
                          'Offline speech recognition is unavailable in this language. You can still type in English or Hindi.',
                          'इस भाषा में ऑफ़लाइन आवाज़ की पहचान उपलब्ध नहीं है। हिंदी या अंग्रेज़ी में टाइप करें।',
                        )}
                </p>
              </div>
            ) : (
              <>
                <div className="voice-wave" data-active={state === 'listening'}>
                  <Wave />
                  <span>
                    <Mic size={29} />
                  </span>
                  <Wave reverse />
                </div>
                <strong aria-live="polite">
                  {text ? '“' + text + '”' : t('Listening…', 'सुन रहे हैं…')}
                </strong>
              </>
            )}
            {state !== 'listening' && (
              <button className="text-action tw:mx-auto" onClick={() => start(preferences.speech)}>
                <RotateCcw size={14} />
                {t('Try again')}
              </button>
            )}
            {state === 'review' && (
              <button
                className="primary-action"
                onClick={() => {
                  close()
                  onSearch(text)
                }}
              >
                <Search size={18} />
                {t('Search')}
              </button>
            )}
            <button
              className={failed ? 'primary-action' : 'text-action tw:mx-auto'}
              onClick={() => {
                // Dismiss the modal before moving focus out of it.
                flushSync(close)
                onType()
              }}
            >
              {t('Type instead', 'टाइप करके खोजें')}
            </button>
            <small>
              <ShieldCheck size={15} />
              {t('On this device only', 'सिर्फ़ इस डिवाइस पर')}
            </small>
          </div>
        </WalletSheet>
      )}
    </>
  )
}
