import { Check } from 'lucide-react'
import { languages, textDirection, useLanguage, type Language, type Preferences } from './language'

export function LanguageSettings() {
  const { preferences, update, t } = useLanguage()
  const choices = Object.keys(languages) as Language[]
  function group(key: keyof Preferences, label: string) {
    const options: Preferences['speech'][] = key === 'app' ? choices : ['auto', ...choices]
    return (
      <section>
        <h2>{label}</h2>
        <div className="language-choice" role="group" aria-label={label}>
          {options.map((language) => {
            const active = preferences[key] === language
            return (
              <button
                key={language}
                type="button"
                className={language === 'auto' ? 'language-auto' : undefined}
                aria-pressed={active}
                dir={language === 'auto' ? undefined : textDirection(language)}
                lang={language === 'auto' ? preferences.app : language}
                onClick={() => {
                  if (key === 'app' && language !== 'auto')
                    update({ ...preferences, app: language })
                  else update({ ...preferences, speech: language })
                }}
              >
                {active && <Check size={16} />}
                {language === 'auto' ? t('Same as app', 'ऐप जैसी') : languages[language]}
              </button>
            )
          })}
        </div>
      </section>
    )
  }
  return (
    <>
      {group('app', t('App language', 'ऐप की भाषा'))}
      {group('speech', t('Voice search language', 'बोलकर खोजने की भाषा'))}
      <p className="muted">
        {t(
          'Saved names, documents and notes stay as you entered them.',
          'आपके सहेजे हुए नाम, दस्तावेज़ और नोट नहीं बदलेंगे।',
        )}
      </p>
    </>
  )
}
