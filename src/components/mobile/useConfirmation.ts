import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export interface Confirmation {
  title: string
  message: string
  action: string
  destructive?: boolean
}
type Ask = (request: Confirmation) => Promise<boolean>

export const ConfirmationContext = createContext<Ask | null>(null)

export function useConfirmation() {
  const ask = useContext(ConfirmationContext)
  if (!ask) throw Error('Missing wallet confirmation provider')
  return ask
}

// The active vault owns the prompt. A lock or unmount always cancels pending work.
export function useConfirmationHost(unlocked: boolean) {
  const [request, setRequest] = useState<Confirmation>()
  const pending = useRef<((accepted: boolean) => void) | null>(null)
  const ask = useCallback<Ask>((next) => {
    if (pending.current) return Promise.resolve(false)
    return new Promise<boolean>((resolve) => {
      pending.current = resolve
      setRequest(next)
    })
  }, [])
  const finish = useCallback((accepted: boolean) => {
    pending.current?.(accepted)
    pending.current = null
    setRequest(undefined)
  }, [])
  useEffect(() => {
    if (!unlocked && pending.current) finish(false)
  }, [unlocked, finish])
  useEffect(() => () => pending.current?.(false), [])
  return { ask, request, finish }
}
