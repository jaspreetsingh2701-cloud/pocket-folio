import { useCallback, useEffect, useRef, useState } from 'react'

export function useToast() {
  const [message, setMessage] = useState('')
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const notify = useCallback((nextMessage: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setMessage(nextMessage)
    timeoutRef.current = setTimeout(() => setMessage(''), 2400)
  }, [])

  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
  }, [])

  return { message, notify }
}