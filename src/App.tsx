import { useLayoutEffect, useState } from 'react'
import {
  LanguageContext,
  readPreferences,
  savePreferences,
  type Preferences,
} from './components/i18n/language'
import './components/search/search.css'
import { MobileExperience } from './components/mobile/MobileExperience'

export default function App() {
  const [preferences, setPreferences] = useState(readPreferences)
  useLayoutEffect(() => {
    document.documentElement.lang = preferences.app
    document.documentElement.dir = ['ar', 'ur'].includes(preferences.app) ? 'rtl' : 'ltr'
  }, [preferences.app])
  function update(next: Preferences) {
    setPreferences(next)
    savePreferences(next)
  }
  return (
    <LanguageContext.Provider value={{ preferences, update }}>
      <MobileExperience />
    </LanguageContext.Provider>
  )
}
