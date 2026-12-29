import { Capacitor, registerPlugin } from '@capacitor/core'

const android = Capacitor.getPlatform() === 'android'
const nativeClipboard = registerPlugin<{
  write(options: { text: string }): Promise<{ token: string }>
  clearIfOwned(options: { token: string }): Promise<void>
}>('SensitiveClipboard')

export const clipboardIntervals = [0, 15, 30, 60, 120]
export const defaultClipboardSeconds = 30

// Browsers have no ownership token. Keep only a digest until expiry, never the answer.
async function fingerprint(text: string) {
  const bytes = new TextEncoder().encode(text.replace(/\r\n/g, '\n'))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return new Uint8Array(hash).join(',')
}

type PendingCopy = { token: string; expiresAt: number }

export function createSensitiveClipboard(onFailure: () => void) {
  let pending: PendingCopy | undefined
  let timer: number | undefined
  let lockCount = 0
  let writing = false
  let clearing = false

  function forget() {
    window.clearTimeout(timer)
    pending = undefined
  }

  async function clearExpired() {
    const copy = pending
    if (!copy || writing || clearing || !document.hasFocus()) return
    const remaining = copy.expiresAt - Date.now()
    if (remaining > 0) {
      window.clearTimeout(timer)
      timer = window.setTimeout(clearExpired, remaining)
      return
    }

    clearing = true
    try {
      if (android) {
        await nativeClipboard.clearIfOwned({ token: copy.token })
      } else {
        const current = await navigator.clipboard.readText()
        if ((await fingerprint(current)) === copy.token) {
          if (pending !== copy || writing || !document.hasFocus()) return
          await navigator.clipboard.writeText('')
        }
      }
      if (pending === copy) forget()
    } catch {
      // A backgrounded app can retry on focus. Never loop on permission denial.
      if (pending === copy && document.hasFocus()) {
        forget()
        onFailure()
      }
    } finally {
      clearing = false
      if (pending && pending !== copy) void clearExpired()
    }
  }

  async function write(text: string, seconds: number) {
    if (writing) throw new Error('Copy in progress')
    writing = true
    const beforeLock = lockCount
    try {
      const receipt = android
        ? await nativeClipboard.write({ text })
        : await navigator.clipboard.writeText(text)
      // A failed write must leave the previous cleanup in place.
      forget()
      if (!seconds) return
      const expiresAt = Date.now() + seconds * 1000
      try {
        if (!receipt && !navigator.clipboard.readText) return onFailure()
        const token = receipt?.token ?? (await fingerprint(text))
        pending = { token, expiresAt: beforeLock === lockCount ? expiresAt : 0 }
      } catch {
        // The write succeeded, but we cannot verify ownership later.
        onFailure()
      }
    } finally {
      writing = false
      void clearExpired()
    }
  }

  function lock() {
    lockCount++
    if (pending) pending.expiresAt = 0
    void clearExpired()
  }

  function listen() {
    window.addEventListener('focus', clearExpired)
    document.addEventListener('visibilitychange', clearExpired)
    return () => {
      window.removeEventListener('focus', clearExpired)
      document.removeEventListener('visibilitychange', clearExpired)
      forget()
    }
  }

  return { write, lock, listen }
}
