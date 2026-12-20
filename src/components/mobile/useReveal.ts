import { useEffect, useState } from 'react'
export function useReveal(autoHide: boolean, initial = false) {
  const [revealed, setRevealed] = useState(initial)
  useEffect(() => {
    if (!revealed) return
    const hide = () => setRevealed(false)
    const timeout = autoHide ? window.setTimeout(hide, 15000) : undefined
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [revealed, autoHide])
  return [revealed, () => setRevealed((value) => !value)] as const
}
