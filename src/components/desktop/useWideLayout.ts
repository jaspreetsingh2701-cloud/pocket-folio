import { useSyncExternalStore } from 'react'

const wideScreen = window.matchMedia('(min-width: 760px)')

function subscribe(onChange: () => void) {
  wideScreen.addEventListener('change', onChange)
  return () => wideScreen.removeEventListener('change', onChange)
}

export function useWideLayout() {
  return useSyncExternalStore(subscribe, () => wideScreen.matches)
}
