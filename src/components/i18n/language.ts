import { createContext, useContext } from 'react'
import { hindi } from './hindi'

export type Language = 'en' | 'hi'
export interface Preferences {
  app: Language
  speech: Language
}
const key = 'pocket-folio-language'
const defaults: Preferences = { app: 'en', speech: 'en' }

export function readPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    return { app: value?.app === 'hi' ? 'hi' : 'en', speech: value?.speech === 'hi' ? 'hi' : 'en' }
  } catch {
    return defaults
  }
}
export function savePreferences(value: Preferences) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Session-only in restricted storage. */
  }
}

export const LanguageContext = createContext({
  preferences: defaults,
  update: (_value: Preferences) => {},
})

export function useLanguage() {
  const { preferences, update } = useContext(LanguageContext)
  const hi = preferences.app === 'hi'
  function t(message: string, translation?: string) {
    if (!hi) return message
    return translation ?? (Object.hasOwn(hindi, message) ? hindi[message] : message)
  }
  return { preferences, update, hi, t }
}
