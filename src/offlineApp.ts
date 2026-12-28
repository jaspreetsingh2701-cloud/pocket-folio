import { Capacitor } from '@capacitor/core'
import { useSyncExternalStore } from 'react'

type Status =
  | 'native'
  | 'development'
  | 'preparing'
  | 'scanner'
  | 'wallet-only'
  | 'ready'
  | 'unavailable'
  | 'updated'
let status: Status = Capacitor.isNativePlatform()
  ? 'native'
  : import.meta.env.DEV
    ? 'development'
    : 'preparing'
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function useOfflineStatus() {
  return useSyncExternalStore(subscribe, () => status)
}
function updateStatus(next: Status) {
  status = next
  listeners.forEach((listener) => listener())
}

export async function prepareOfflineApp(refreshing: boolean) {
  if (status === 'native') return
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    updateStatus('unavailable')
    return
  }
  try {
    if (import.meta.env.DEV) {
      // The dev worker clears obsolete shell files without touching IndexedDB.
      const previous = await navigator.serviceWorker.getRegistration('/')
      if (previous) await previous.update()
      return
    }
    const buildId = import.meta.env.VITE_APP_RELEASE.id
    navigator.serviceWorker.addEventListener('message', ({ data }) => {
      if (data?.type === 'scanner-status' && data.id === buildId)
        updateStatus(data.ready ? 'ready' : 'wallet-only')
    })
    async function verify() {
      const controller = navigator.serviceWorker.controller
      if (!controller) return
      const shell = await caches.match('/index.html', {
        cacheName: 'pocket-folio-shell-' + buildId,
      })
      if (!shell) {
        if (!registration.installing) updateStatus('updated')
        return
      }
      updateStatus('scanner')
      controller.postMessage({ type: 'prepare-scanner' })
    }
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => void verify().catch(() => updateStatus('unavailable')),
    )
    // A phone can still have the previous worker on the recovery page.
    if (refreshing && registration.active && !registration.installing) await registration.update()
    const worker = registration.installing
    if (worker)
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && status === 'preparing') updateStatus('unavailable')
      })
    await navigator.serviceWorker.ready
    await verify()
  } catch {
    updateStatus('unavailable')
  }
}
