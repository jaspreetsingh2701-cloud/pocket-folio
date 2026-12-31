import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import type { DetailInput } from './quickDetails'
import { FieldValue } from './FieldValue'
import { validateValue } from './validateValue'
import { validateDetail } from './timeline'
import { WalletPicker } from './WalletPicker'
import { useState } from 'react'
import { PageHeader } from './WalletUI'
import { reusableDetails } from './cardTemplates'
import type { Wallet, WalletField, WalletFieldType } from './mobileData'

const fieldTypes = [
  { value: 'input', label: 'Text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'radio', label: 'Choose from a list' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone' },
  { value: 'url', label: 'Website URL' },
  { value: 'password', label: 'Password / secret' },
] as const

interface Props {
  cards: Wallet[]
  field?: WalletField
  siblings: WalletField[]
  initial?: DetailInput
  onSave: (details: DetailInput[]) => void
  onCancel: () => void
}

export function MobileFieldEditor({
  cards,
  siblings,
  field,
  initial = field,
  onSave,
  onCancel,
}: Props) {
  const { t } = useLanguage()
  const [label, setLabel] = useState(initial?.label ?? '')
  const [value, setValue] = useState(initial?.value ?? '')
  const [type, setType] = useState<WalletFieldType>(initial?.type ?? 'input')
  const [sensitive, setSensitive] = useState(!!initial?.sensitive)
  const reusable = reusableDetails(cards, label, field?.id)
  const [optionsText, setOptionsText] = useState((initial?.options ?? []).join(', '))
  const [expiresOn, setExpiresOn] = useState(initial?.expiresOn ?? '')
  const [validationError, setValidationError] = useState('')
  const options = optionsText
    .split(',')
    .map((option) => option.trim())
    .filter(Boolean)
  return (
    <main className="mobile-content field-editor-screen">
      <PageHeader title={field ? t('Detail settings') : t('More options')} onBack={onCancel} />
      <label className="form-label">
        {t('Name')}{' '}
        <input
          autoFocus
          maxLength={limits.label}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={t('e.g. Passport number')}
        />
      </label>
      {!!reusable.length && (
        <section className="wallet-panel action-list">
          <p className="muted tw:py-2">
            {t('Already saved elsewhere. Copy a value to reuse it here.')}
          </p>
          {reusable.map(({ card, field: source }) => (
            <button
              key={source.id}
              onClick={() => {
                setValue(source.value)
                setSensitive(sensitive || !!source.sensitive)
                setType(source.type ?? 'input')
                setOptionsText((source.options ?? []).join(', '))
              }}
            >
              {t('Use')} {source.label} {t('from')} {card.title}
            </button>
          ))}
        </section>
      )}
      <WalletPicker<WalletFieldType>
        label={t('Format')}
        value={type}
        options={fieldTypes}
        onChange={setType}
      />
      {type === 'radio' && (
        <label className="form-label">
          {t('Options (comma separated)')}{' '}
          <input
            maxLength={limits.value.textarea}
            value={optionsText}
            onChange={(event) => setOptionsText(event.target.value)}
            placeholder={t('e.g. Tourist, Business, Transit')}
          />
        </label>
      )}
      <FieldValue
        label={t('Detail')}
        fieldName={label}
        value={value}
        type={type}
        options={options}
        setValue={setValue}
        sensitive={sensitive}
      />
      <label className="form-label">
        {t('Expiry / renewal date (optional)')}{' '}
        <input
          type="date"
          value={expiresOn}
          onChange={(event) => setExpiresOn(event.target.value)}
        />
      </label>
      <label className="tw:flex tw:items-center tw:gap-3">
        <input
          type="checkbox"
          checked={sensitive || type === 'password'}
          disabled={type === 'password'}
          onChange={(e) => setSensitive(e.target.checked)}
        />
        {t('Hide as a private detail')}
      </label>
      {validationError && (
        <p className="field-validation-error" role="alert">
          {validationError}
        </p>
      )}
      <button
        className="save-form-button"
        onClick={() => {
          if (!label.trim()) {
            setValidationError('Give this detail a name.')
            return
          }
          const error =
            validateValue(value.trim(), type, options) ||
            validateDetail(siblings, {
              id: field?.id ?? '',
              label,
              value: value.trim(),
              type,
              expiresOn,
            })
          if (error) {
            setValidationError(error)
            return
          }
          setValidationError('')
          onSave([
            {
              label: label.trim(),
              value: value.trim(),
              type,
              options: type === 'radio' ? options : undefined,
              expiresOn: expiresOn || undefined,
              sensitive: sensitive || type === 'password',
            },
          ])
        }}
      >
        {t('Save detail')}
      </button>
    </main>
  )
}
