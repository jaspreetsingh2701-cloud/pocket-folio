import { limits, nameLength, cleanName, profileNameError } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useBackAction } from './useBackAction'
import { useState } from 'react'
import { ArrowRight, Check, ListChecks } from 'lucide-react'
import { WalletLogo } from '../WalletLogo'
import { starterCards, type CardTemplate } from './cardTemplates'
import { cardIcons } from './cardIcons'
import { PageHeader } from './WalletUI'

interface Props {
  onContinue: (name: string, selection: CardTemplate[], grocery?: boolean) => void
  existing?: boolean
  otherNames?: string[]
  onCancel?: () => void
}

export function MobileWelcome({ onContinue, existing, otherNames = [], onCancel }: Props) {
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [choosing, setChoosing] = useState(false)
  useBackAction(choosing ? undefined : onCancel)
  const [selected, setSelected] = useState(starterCards)
  const [grocery, setGrocery] = useState(false)
  const cleaned = cleanName(name)
  const error = profileNameError(name, otherNames)
  if (!choosing)
    return (
      <main className="mobile-content welcome-screen">
        <WalletLogo className="vault-emblem" />
        <div className="welcome-copy">
          <span className="welcome-eyebrow">POCKET VAULT</span>
          <h1>{onCancel ? t('Add a profile') : t('Your life’s details, in one pocket.')}</h1>
          <p>
            {onCancel
              ? t('Everyone who unlocks this vault can switch between its profiles.')
              : t('What should we call you?')}
          </p>
        </div>
        <form
          className="welcome-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (error) return
            if (existing) onContinue(cleaned, [])
            else setChoosing(true)
          }}
        >
          <label htmlFor="welcome-name">{onCancel ? t('Profile name') : t('Your name')}</label>
          <input
            id="welcome-name"
            autoComplete={onCancel ? 'off' : 'name'}
            placeholder={t('Enter a name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <small>
            {nameLength(cleaned)} / {limits.profile}
          </small>
          {name && error && <p role="alert">{t(error)}</p>}
          <button type="submit" disabled={!!error}>
            {t('Continue')} <ArrowRight size={17} />
          </button>
        </form>
        {onCancel && (
          <button className="text-action" onClick={onCancel}>
            {t('Cancel')}
          </button>
        )}
      </main>
    )
  return (
    <main className="mobile-content">
      <PageHeader title={t('Choose Home cards')} onBack={() => setChoosing(false)} />
      <p className="muted tw:mb-5">
        {t('Select the cards you want. You can add or reorder cards later.')}
      </p>
      <div className="wallet-panel action-list">
        {starterCards.map((item) => {
          const checked = selected.includes(item)
          const Icon = cardIcons[item.icon]
          return (
            <button
              className="answer-row"
              key={item.title}
              aria-pressed={checked}
              onClick={() =>
                setSelected(
                  checked ? selected.filter((card) => card !== item) : [...selected, item],
                )
              }
            >
              <span className="card-badge" data-tone={item.tone}>
                <Icon size={20} />
              </span>
              <span className="tw:flex-1 tw:min-w-0">
                <strong>{t(item.title)}</strong>
                <small className="tw:block">
                  {item.title === 'ID'
                    ? t('About me, contact, address and identity')
                    : item.fields
                        .slice(0, 3)
                        .map((f) => t(f.label))
                        .join(', ')}
                </small>
              </span>
              <span className="answer-mark">{checked && <Check size={16} />}</span>
            </button>
          )
        })}
        <button className="answer-row" aria-pressed={grocery} onClick={() => setGrocery(!grocery)}>
          <span className="card-badge" data-tone="mint">
            <ListChecks size={20} />
          </span>
          <span className="tw:flex-1 tw:min-w-0">
            <strong>{t('Grocery list')}</strong>
            <small className="tw:block">{t('Checklist')}</small>
          </span>
          <span className="answer-mark">{grocery && <Check size={16} />}</span>
        </button>
      </div>
      <button
        className="primary-action tw:mt-6"
        onClick={() =>
          onContinue(
            cleaned,
            starterCards.filter((item) => selected.includes(item)),
            grocery,
          )
        }
      >
        {selected.length || grocery ? t('Create my wallet') : t('Start with an empty wallet')}{' '}
        <ArrowRight size={17} />
      </button>
    </main>
  )
}
