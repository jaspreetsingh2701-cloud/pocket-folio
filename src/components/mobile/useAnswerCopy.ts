import { useCallback, useEffect, useRef, useState } from 'react'
import { createSensitiveClipboard, defaultClipboardSeconds } from './sensitiveClipboard'
import type { WalletField } from './mobileData'

export function useAnswerCopy(clipboardSeconds: number) {
  const [copiedFields, setCopiedFields] = useState<string[]>([])
  const [copyError, setCopyError] = useState('')
  const [clipboard] = useState(() =>
    createSensitiveClipboard(() =>
      setCopyError('Couldn’t clear the clipboard. Clear it manually before sharing this device.'),
    ),
  )
  useEffect(() => clipboard.listen(), [clipboard])
  const attempt = useRef(0)

  const clearFeedback = useCallback(() => {
    attempt.current++
    setCopiedFields([])
    setCopyError('')
  }, [])

  const resetClipboard = useCallback(() => {
    clearFeedback()
    clipboard.lock()
  }, [clipboard, clearFeedback])

  function copyRecoveryKey(key: string) {
    clearFeedback()
    return clipboard.write(
      key,
      Math.min(clipboardSeconds || defaultClipboardSeconds, defaultClipboardSeconds),
    )
  }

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
      await clipboard.write(content, clipboardSeconds)
    } catch {
      if (current === attempt.current)
        setCopyError('Couldn’t copy. Allow clipboard access and try again.')
      return false
    }
    if (current !== attempt.current) return false
    setCopiedFields(answers.map((field) => field.id))
    return true
  }

  return { copyRecoveryKey, copyFields, copiedFields, copyError, clearFeedback, resetClipboard }
}
