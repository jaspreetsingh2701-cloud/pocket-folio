import type { WalletFieldType } from './mobileData'
import { WalletPicker } from './WalletPicker'
interface Props {
  label?: string
  autoFocus?: boolean
  value: string
  setValue: (v: string) => void
  type?: WalletFieldType
  options?: string[]
  sensitive?: boolean
}
export function FieldValue({
  label = 'Value',
  autoFocus = false,
  value,
  setValue,
  type = 'input',
  options = [],
  sensitive,
}: Props) {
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
  ) : (
    <label className="form-label field-value-input">
      {label}
      {type === 'textarea' ? (
        <textarea
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Enter details"
          rows={3}
        />
      ) : (
        <input
          autoFocus={autoFocus}
          step={type === 'number' ? 'any' : undefined}
          type={type === 'input' ? (sensitive ? 'password' : 'text') : type}
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
    </label>
  )
}
