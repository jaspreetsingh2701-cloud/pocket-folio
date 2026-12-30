import { useLanguage } from '../i18n/language'
import { PasswordInput } from './PasswordInput'
import { LocationPicker } from './LocationPicker'
import { isLocationField } from './schedule'
import type { WalletFieldType } from './mobileData'
import { WalletPicker } from './WalletPicker'
interface Props {
  label?: string
  autoFocus?: boolean
  fieldName?: string
  value: string
  setValue: (v: string) => void
  type?: WalletFieldType
  options?: string[]
  sensitive?: boolean
}
export function FieldValue({
  label = 'Value',
  fieldName = label,
  autoFocus = false,
  value,
  setValue,
  type = 'input',
  options = [],
  sensitive,
}: Props) {
  const { t } = useLanguage()
  return type === 'checkbox' ? (
    <label className="form-label field-value-input">
      <span>{label}</span>
      <input
        autoFocus={autoFocus}
        type="checkbox"
        checked={value === 'true'}
        onChange={(event) => setValue(String(event.target.checked))}
      />
    </label>
  ) : type === 'radio' ? (
    <WalletPicker
      label={label}
      value={value}
      options={[
        { value: '', label: 'Choose an option' },
        ...Array.from(new Set(options), (option) => ({ value: option, label: option })),
      ]}
      onChange={setValue}
    />
  ) : type === 'password' || (type === 'input' && sensitive) ? (
    <div className="form-label field-value-input">
      <PasswordInput
        label={label}
        autoFocus={autoFocus}
        value={value}
        autoComplete="off"
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  ) : (
    <div className="field-value-input">
      <label className="form-label">
        {label}
        {type === 'textarea' ? (
          <textarea
            autoFocus={autoFocus}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={t('Enter details')}
            rows={3}
          />
        ) : (
          <input
            autoFocus={autoFocus}
            step={type === 'number' ? 'any' : undefined}
            type={type === 'input' ? 'text' : type}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </label>
      {isLocationField({ label: fieldName, type, sensitive }) && (
        <LocationPicker value={value} onChange={setValue} />
      )}
    </div>
  )
}
