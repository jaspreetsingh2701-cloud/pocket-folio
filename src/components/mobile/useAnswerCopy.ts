import { useCallback, useEffect, useRef, useState } from 'react'
import type { WalletField } from './mobileData'

export function useAnswerCopy(clipboardSeconds: number) {
  const [copiedFields, setCopiedFields] = useState<string[]>([])
  const [copyError, setCopyError] = useState('')
  const clipboardTimer = useRef<number>(undefined)
  const attempt = useRef(0)

  const clearFeedback = useCallback(() => {
    attempt.current++
    setCopiedFields([])
    setCopyError('')
  }, [])

  const resetClipboard = useCallback(() => {
    window.clearTimeout(clipboardTimer.current)
    clearFeedback()
  }, [clearFeedback])

  useEffect(() => {
    if (!copiedFields.length && !copyError) return
    const timer = window.setTimeout(clearFeedback, copyError ? 4000 : 2400)
    return () => window.clearTimeout(timer)
  }, [copiedFields, copyError, clearFeedback])

  async function copyFields(fields: WalletField[], labels = false) {
    const answers = fields.filter((field) => field.value.trim())
    if (!answers.length) return false
    const content = answers
      .map((field) => (labels ? field.label + ': ' + field.value : field.value))
      .join('\n')
    clearFeedback()
    const current = attempt.current
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      if (current === attempt.current)
        setCopyError('Couldn’t copy. Allow clipboard access and try again.')
      return false
    }
    if (current !== attempt.current) return false
    setCopiedFields(answers.map((field) => field.id))
    window.clearTimeout(clipboardTimer.current)
    if (clipboardSeconds && typeof navigator.clipboard.readText === 'function') {
      clipboardTimer.current = window.setTimeout(async () => {
        if (!document.hasFocus()) return
        try {
          // Windows may convert newlines in a multi-answer copy to CRLF.
          const text = await navigator.clipboard.readText()
          if (text.replace(/\r\n/g, '\n') === content.replace(/\r\n/g, '\n'))
            await navigator.clipboard.writeText('')
        } catch {
          // Some browsers allow clipboard writes but block reads.
        }
      }, clipboardSeconds * 1000)
    }
    return true
  }

  return { copyFields, copiedFields, copyError, clearFeedback, resetClipboard }
}
