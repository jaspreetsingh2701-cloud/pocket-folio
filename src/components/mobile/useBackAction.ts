import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { Capacitor } from '@capacitor/core'

type Action = { current: () => void }
const pages = new Set<Action>()
const sheets = new Set<Action>()
let returningHome = false
const nativeBack = Capacitor.getPlatform() === 'android'

function currentAction() {
  return Array.from(sheets.size ? sheets : pages).at(-1)
}

if (nativeBack) {
  window.addEventListener('pocket-vault-back', (event) => {
    const action = currentAction()
    if (!action) return
    event.preventDefault()
    flushSync(() => action.current())
  })
}

// One same-URL entry lets device Back follow the same path as the visible
// back button. No card names, IDs or vault state go into browser history.
function syncHistory() {
  if (nativeBack || returningHome) return
  const active = sheets.size > 0 || pages.size > 0
  if (active && !history.state?.vaultBack) {
    history.pushState({ vaultBack: true }, '')
  } else if (!active && history.state?.vaultBack) {
    returningHome = true
    history.back()
  }
}

window.addEventListener('popstate', () => {
  if (!returningHome && !history.state?.vaultBack) {
    const action = currentAction()
    if (action) flushSync(() => action.current())
  }
  returningHome = false
  syncHistory()
})

// A reload starts at the vault entry screen even if it was initiated in a subpage.
if (history.state?.vaultBack) syncHistory()

export function useBackAction(onBack?: () => void, layer: 'page' | 'sheet' = 'page') {
  const action = useRef(() => {})
  useLayoutEffect(() => {
    action.current = onBack ?? (() => {})
  }, [onBack])
  const enabled = Boolean(onBack)
  useLayoutEffect(() => {
    if (!enabled) return
    const stack = layer === 'sheet' ? sheets : pages
    stack.add(action)
    syncHistory()
    return () => {
      stack.delete(action)
      // Allow the replacement screen to register before removing the entry.
      queueMicrotask(syncHistory)
    }
  }, [enabled, layer])
}
