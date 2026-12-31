import { createContext, useContext } from 'react'
import { hindi } from './hindi'
import { translations } from './translations'

export const languages = {
  en: 'English',
  hi: 'हिन्दी',
  es: 'Español',
  fr: 'Français',
  ur: 'اردو',
  ar: 'العربية',
}
export type Language = keyof typeof languages
export const speechLocales: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  ur: 'ur-PK',
  ar: 'ar-SA',
}
export function textDirection(language: Language) {
  return language === 'ar' || language === 'ur' ? 'rtl' : 'ltr'
}

function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(languages, value)
}
export function translate(language: Language, message: string, translation?: string) {
  if (language === 'en') return message
  if (language === 'hi')
    return translation ?? (Object.hasOwn(hindi, message) ? hindi[message] : message)
  const catalog = translations[language]
  return Object.hasOwn(catalog, message) ? catalog[message] : message
}
export interface Preferences {
  app: Language
  speech: Language | 'auto'
}
const key = 'pocket-folio-language'
const defaults: Preferences = { app: 'en', speech: 'auto' }

export function readPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    return {
      app: isLanguage(value?.app) ? value.app : 'en',
      speech: isLanguage(value?.speech) ? value.speech : 'auto',
    }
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
    return translate(preferences.app, message, translation)
  }
  return { preferences, update, hi, t }
}
