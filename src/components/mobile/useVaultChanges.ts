import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { VaultSession } from '../../security/vaultLifecycle'
import { isVaultCurrent } from './mobileDatabase'
import { subscribeToReset } from './resetVault'

// Broadcasts carry no private data. Recheck after suspension or a missed message.
export function useVaultChanges(
  session: VaultSession | null,
  preserveDraft: (() => Promise<void>) | null,
) {
  const lockPending = useRef(preserveDraft)
  useLayoutEffect(() => {
    lockPending.current = preserveDraft
  }, [preserveDraft])
  const [outdated, setOutdated] = useState<VaultSession>()
  useEffect(() => {
    let active = true
    async function check() {
      if (!session?.isUnlocked) return
      try {
        const current = await isVaultCurrent(session)
        if (active && !current) setOutdated(session)
      } catch {
        // A failed read is not evidence of a conflict. The write guard still applies.
      }
    }
    const unsubscribe = subscribeToReset(check, (event) => {
      // A password change or restore locks other tabs. If this tab has edits,
      // use the normal lock path to keep its encrypted draft in memory.
      if (event === 'restored' && session && lockPending.current) {
        void lockPending.current()
        return true
      }
      session?.lock()
      return false
    })
    void check()
    window.addEventListener('focus', check)
    return () => {
      active = false
      unsubscribe?.()
      window.removeEventListener('focus', check)
    }
  }, [session])
  return session === outdated
}
