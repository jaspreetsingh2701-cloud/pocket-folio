import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { WalletPicker } from './WalletPicker'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { cardIcons } from './cardIcons'
import { PageHeader, CardHeading } from './WalletUI'
import { cardColours } from './walletDisplay'
import type { Wallet } from './mobileData'

interface Props {
  compact: boolean
  draft?: Wallet
  wallet?: Wallet
  owner: string
  categories: string[]
  onSave: (title: string, tone: string, category: string, icon?: string) => void
  onCancel: () => void
}

export function MobileCardEditor({
  compact,
  wallet,
  draft,
  owner,
  categories,
  onSave,
  onCancel,
}: Props) {
  const { t } = useLanguage()
  const initial = wallet ?? draft
  const [title, setTitle] = useState(initial?.title ?? '')
  const [tone, setTone] = useState(initial?.tone ?? 'sky')
  const [category, setCategory] = useState(initial?.category ?? 'Personal')

  const [icon, setIcon] = useState(initial?.icon)
  const card = {
    ...initial,
    icon,
    id: initial?.id ?? 'new',
    title: title.trim() || 'Your new card',
    owner: initial?.owner ?? owner,
    fields: initial?.fields ?? [],
    tone,
  }
  return (
    <main className="mobile-content">
      <PageHeader
        title={wallet ? t('Edit card') : t('Create card')}
        onBack={onCancel}
        action={
          <button className="text-action" onClick={onCancel}>
            {t('Cancel')}
          </button>
        }
      />
      <CardHeading card={card} compact={compact} />
      {draft && (
        <p className="muted tw:mt-4">{draft.fields.map((field) => field.label).join(' · ')}</p>
      )}
      <form
        className="tw:grid tw:gap-4 tw:mt-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (title.trim() && (title.trim().length <= limits.card || title === initial?.title))
            onSave(title.trim(), tone, category, icon)
        }}
      >
        <label className="form-label">
          {t('Card name')}{' '}
          <input
            required
            maxLength={limits.card}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('e.g. Travel')}
          />
        </label>
        <WalletPicker
          label={t('Category')}
          value={category}
          options={[...new Set([...categories, category])].map((name) => ({
            value: name,
            label: name,
          }))}
          onChange={setCategory}
        />
        <fieldset>
          <legend>{t('Card colour')}</legend>
          <div className="tw:flex tw:justify-between tw:mt-4">
            {Object.entries(cardColours).map(([id, name]) => (
              <button
                type="button"
                key={id}
                className="card-swatch"
                data-tone={id}
                aria-label={name}
                aria-pressed={tone === id}
                onClick={() => setTone(id)}
              >
                {tone === id && <Check size={20} />}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('Card icon')}</legend>
          <div className="tw:flex tw:flex-wrap tw:gap-2 tw:mt-3">
            {Object.entries(cardIcons).map(([key, Icon]) => (
              <button
                key={key}
                className="wallet-icon-button"
                type="button"
                aria-label={key.replace(/([a-z])([A-Z])/g, '$1 $2')}
                aria-pressed={icon === key}
                onClick={() => setIcon(key)}
              >
                <Icon size={19} />
              </button>
            ))}
          </div>
        </fieldset>
        <button className="primary-action tw:mt-4" disabled={!title.trim()}>
          {wallet ? t('Save changes') : t('Create card')}
        </button>
      </form>
    </main>
  )
}
