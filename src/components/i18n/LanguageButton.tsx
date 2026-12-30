import { useState } from 'react'
import { Languages, Check } from 'lucide-react'
import { WalletSheet } from '../mobile/WalletSheet'
import { useLanguage, type Language } from './language'

export function LanguageChoice({
  label,
  value,
  onChange,
}: {
  label: string
  value: Language
  onChange: (next: Language) => void
}) {
  return (
    <div className="language-choice" role="group" aria-label={label}>
      {(['en', 'hi'] as const).map((language) => (
        <button
          type="button"
          key={language}
          lang={language}
          aria-pressed={value === language}
          onClick={() => onChange(language)}
        >
          {value === language && <Check size={16} />}
          {language === 'hi' ? 'हिन्दी' : 'English'}
        </button>
      ))}
    </div>
  )
}

export function LanguageButton({ full = false }: { full?: boolean }) {
  const { preferences, update, t, hi } = useLanguage()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(preferences)
  const label = t('Language')
  return (
    <>
      <button
        type="button"
        className="vault-language"
        aria-label={label}
        title={label}
        onClick={() => {
          setDraft(preferences)
          setOpen(true)
        }}
      >
        <Languages size={17} />
        {full ? label : hi ? 'हिंदी' : 'EN'}
      </button>
      {open && (
        <WalletSheet title={label} onClose={() => setOpen(false)}>
          <div className="tw:grid tw:gap-3">
            <strong>{t('App language', 'ऐप की भाषा')}</strong>
            <LanguageChoice
              label={t('App language', 'ऐप की भाषा')}
              value={draft.app}
              onChange={(app) => setDraft({ ...draft, app })}
            />
            <strong>{t('Voice search language', 'बोलकर खोजने की भाषा')}</strong>
            <LanguageChoice
              label={t('Voice search language', 'बोलकर खोजने की भाषा')}
              value={draft.speech}
              onChange={(speech) => setDraft({ ...draft, speech })}
            />
            <p className="muted">
              {t(
                'Saved names, documents and notes stay as you entered them.',
                'आपके सहेजे हुए नाम, दस्तावेज़ और नोट नहीं बदलेंगे।',
              )}
            </p>
            <button
              className="primary-action"
              onClick={() => {
                update(draft)
                setOpen(false)
              }}
            >
              {t('Done', 'हो गया')}
            </button>
          </div>
        </WalletSheet>
      )}
    </>
  )
}
