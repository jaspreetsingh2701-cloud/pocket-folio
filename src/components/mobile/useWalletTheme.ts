import { useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { clipboardIntervals, defaultClipboardSeconds } from './sensitiveClipboard'

export type ThemePreference = 'light' | 'dark' | 'system'
const themeKey = 'pocket-folio-theme'
const darkMode = window.matchMedia('(prefers-color-scheme: dark)')

function subscribe(onChange: () => void) {
  darkMode.addEventListener('change', onChange)
  return () => darkMode.removeEventListener('change', onChange)
}

function readTheme(): ThemePreference {
  try {
    const stored = localStorage.getItem(themeKey)
    if (stored === 'dark' || stored === 'system') return stored
  } catch {
    /* Local storage may be unavailable. */
  }
  return 'light'
}

export function useWalletTheme() {
  const [preference, setPreference] = useState(readTheme)
  const systemDark = useSyncExternalStore(subscribe, () => darkMode.matches)
  function changeTheme(next: ThemePreference) {
    setPreference(next)
    try {
      localStorage.setItem(themeKey, next)
    } catch {
      /* Keep the selection for this session. */
    }
  }
  const theme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference
  return { theme, preference, changeTheme }
}

export const leathers = {
  Cognac: ['#bd784c', '#60321f', '#f2c28f'],
  Chestnut: ['#945b3c', '#3a1b16', '#d6ab98'],
  Olive: ['#6c7654', '#293829', '#bdce9e'],
  Bordeaux: ['#a3535e', '#421726', '#e7aebd'],
  Marine: ['#49668b', '#1b2c42', '#a6c6ec'],
} as const

export type Leather = keyof typeof leathers
export type WalletPreferences = {
  layout: 'cards' | 'compact'
  leather: Leather
  reduceMotion: boolean
  tapToEdit: boolean
  largeText: boolean
  haptics: boolean
  conceal: boolean
  shield: boolean
  lockOnExit: boolean
  expiryDays: number
  clipboardSeconds: number
  backupDays: number
}
const defaults: WalletPreferences = {
  layout: 'cards',
  leather: 'Cognac',
  reduceMotion: false,
  tapToEdit: false,
  largeText: false,
  haptics: false,
  conceal: true,
  shield: true,
  lockOnExit: false,
  expiryDays: 30,
  clipboardSeconds: defaultClipboardSeconds,
  backupDays: 30,
}
const settingsKey = 'pocket-folio-preferences'
function readPreferences(): WalletPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) ?? '{}')
    const prefs = { ...defaults }
    for (const key of Object.keys(defaults) as (keyof WalletPreferences)[]) {
      if (typeof saved[key] === typeof defaults[key]) Object.assign(prefs, { [key]: saved[key] })
    }
    if (!clipboardIntervals.includes(prefs.clipboardSeconds))
      prefs.clipboardSeconds = defaultClipboardSeconds
    if (!Object.hasOwn(leathers, prefs.leather)) prefs.leather = defaults.leather
    if (prefs.layout !== 'compact') prefs.layout = 'cards'
    return prefs
  } catch {
    return defaults
  }
}

// Keep CSS surfaces and the browser's theme-color on the same opaque sRGB value.
const backgrounds = {
  Cognac: { light: '#fcf1e5', dark: '#211816' },
  Chestnut: { light: '#f6ece7', dark: '#191314' },
  Olive: { light: '#f0f4e9', dark: '#151918' },
  Bordeaux: { light: '#f9ecf0', dark: '#1b1217' },
  Marine: { light: '#ebf2fb', dark: '#13171d' },
  compact: { light: '#f7f1e7', dark: '#191b1b' },
} satisfies Record<Leather | 'compact', Record<'light' | 'dark', string>>

export function useWalletPreferences(theme: 'light' | 'dark') {
  const [preferences, setPreferences] = useState(readPreferences)
  function updatePreferences(change: Partial<WalletPreferences>) {
    const next = { ...preferences, ...change }
    setPreferences(next)
    try {
      localStorage.setItem(settingsKey, JSON.stringify(next))
    } catch {
      /* Session-only preferences when storage is unavailable. */
    }
  }
  const surface = preferences.layout === 'compact' ? 'compact' : preferences.leather
  const background = backgrounds[surface][theme]
  useLayoutEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = background
    document.documentElement.style.setProperty('--wallet-background', background)
  }, [background])
  const [light, deep, thread] = leathers[preferences.leather]
  return {
    preferences,
    updatePreferences,
    palette: {
      '--leather-light': light,
      '--leather-deep': deep,
      '--thread': thread,
    } as React.CSSProperties,
  }
}
