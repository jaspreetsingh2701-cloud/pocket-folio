import { WalletPicker } from './WalletPicker'
import { useState } from 'react'
import { PageHeader } from './WalletUI'
import { reusableDetails } from './cardTemplates'
import type { Wallet, WalletField, WalletFieldType } from './mobileData'

const fieldTypes = [
  { value: 'input', label: 'Text input' },
  { value: 'textarea', label: 'Textarea (3 lines)' },
  { value: 'radio', label: 'Radio buttons' },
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
  onSave: (
    label: string,
    value: string,
    type: WalletFieldType,
    options: string[],
    expiresOn: string,
    sensitive: boolean,
  ) => void
  onCancel: () => void
}

export function MobileFieldEditor({ cards, field, onSave, onCancel }: Props) {
  const [label, setLabel] = useState(field?.label ?? '')
  const [value, setValue] = useState(field?.value ?? '')
  const [type, setType] = useState<WalletFieldType>(field?.type ?? 'input')
  const [sensitive, setSensitive] = useState(!!field?.sensitive)
  const reusable = reusableDetails(cards, label, field?.id)
  const [optionsText, setOptionsText] = useState((field?.options ?? []).join(', '))
  const [expiresOn, setExpiresOn] = useState(field?.expiresOn ?? '')
  const [validationError, setValidationError] = useState('')
  const options = optionsText
    .split(',')
    .map((option) => option.trim())
    .filter(Boolean)
  return (
    <main className="mobile-content field-editor-screen">
      <PageHeader title={field ? 'Edit detail' : 'Add detail'} onBack={onCancel} />
      <label className="form-label">
        Field label
        <input
          autoFocus
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="e.g. Passport number"
        />
      </label>
      {!!reusable.length && (
        <section className="wallet-panel action-list">
          <p className="muted tw:py-2">Already saved elsewhere. Copy a value to reuse it here.</p>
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
              Use {source.label} from {card.title}
            </button>
          ))}
        </section>
      )}
      <WalletPicker<WalletFieldType>
        label="Field type"
        value={type}
        options={fieldTypes}
        onChange={setType}
      />
      {type === 'radio' && (
        <label className="form-label">
          Options (comma separated)
          <input
            value={optionsText}
            onChange={(event) => setOptionsText(event.target.value)}
            placeholder="e.g. Tourist, Business, Transit"
          />
        </label>
      )}
      {type === 'checkbox' ? (
        <label className="form-label field-value-input">
          <span>Value</span>
          <input
            type="checkbox"
            checked={value === 'true'}
            onChange={(event) => setValue(String(event.target.checked))}
          />
        </label>
      ) : type === 'radio' ? (
        <WalletPicker
          label="Value"
          value={value}
          options={[
            { value: '', label: 'Choose an option' },
            ...Array.from(new Set(options), (option) => ({ value: option, label: option })),
          ]}
          onChange={setValue}
        />
      ) : (
        <label className="form-label field-value-input">
          Value
          {type === 'textarea' ? (
            <textarea
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Enter details"
              rows={3}
            />
          ) : (
            <input
              type={type === 'input' ? (sensitive ? 'password' : 'text') : type}
              autoComplete="off"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          )}
        </label>
      )}
      <label className="form-label">
        Expiry / renewal date (optional)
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
        Hide as a private detail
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
            setValidationError('Enter a field label.')
            return
          }
          if (type === 'radio' && options.length === 0) {
            setValidationError('Add at least one option.')
            return
          }
          if (type === 'radio' && value && !options.includes(value)) {
            setValidationError('Choose a value from the current options.')
            return
          }
          if (type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            setValidationError('Enter a valid email address.')
            return
          }
          if (type === 'url' && value) {
            try {
              new URL(value)
            } catch {
              setValidationError('Enter a valid URL including https://.')
              return
            }
          }
          if (type === 'tel' && value && !/^[+()\d\s.-]{7,20}$/.test(value)) {
            setValidationError('Enter a valid phone number.')
            return
          }
          setValidationError('')
          onSave(label.trim(), value.trim(), type, options, expiresOn, sensitive)
        }}
      >
        Save detail
      </button>
    </main>
  )
}
