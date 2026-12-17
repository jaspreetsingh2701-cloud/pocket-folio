import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { WalletField, WalletFieldType } from './mobileData'

interface Props { field?: WalletField; onSave: (label: string, value: string, type: WalletFieldType, options: string[], expiresOn?: string) => void; onCancel: () => void }

export function MobileFieldEditor({ field, onSave, onCancel }: Props) {
  const [label, setLabel] = useState(field?.label ?? '')
  const [value, setValue] = useState(field?.value ?? '')
  const [type, setType] = useState<WalletFieldType>(field?.type ?? 'input')
  const [optionsText, setOptionsText] = useState((field?.options ?? []).join(', '))
  const [expiresOn, setExpiresOn] = useState(field?.expiresOn ?? '')
  const [validationError, setValidationError] = useState('')
  const options = optionsText.split(',').map((option) => option.trim()).filter(Boolean)
  return (
    <main className="mobile-content field-editor-screen">
      <div className="editor-heading"><button onClick={onCancel} aria-label="Go back"><ArrowLeft size={18} /></button><h1>{field ? 'Edit value' : 'Add a value'}</h1></div>
      <label className="form-label">Field label<input autoFocus value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Passport number" /></label>
      <label className="form-label">Field type<select value={type} onChange={(event) => setType(event.target.value as WalletFieldType)}><option value="input">Text input</option><option value="textarea">Textarea (3 lines)</option><option value="radio">Radio buttons</option><option value="checkbox">Checkbox</option><option value="date">Date</option><option value="number">Number</option><option value="email">Email</option><option value="tel">Phone</option><option value="url">Website URL</option><option value="password">Password / secret</option></select></label>
      {type === 'radio' && <label className="form-label">Options (comma separated)<input value={optionsText} onChange={(event) => setOptionsText(event.target.value)} placeholder="e.g. Tourist, Business, Transit" /></label>}
      {type === 'checkbox' ? <label className="form-label field-value-input"><span>Value</span><input type="checkbox" checked={value === 'true'} onChange={(event) => setValue(String(event.target.checked))} /></label> : type === 'radio' ? <label className="form-label">Value<select value={value} onChange={(event) => setValue(event.target.value)}><option value="">Choose an option</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label> : <label className="form-label field-value-input">Value{type === 'textarea' ? <textarea value={value} onChange={(event) => setValue(event.target.value)} placeholder="Enter details" rows={3} /> : <input type={type === 'input' ? 'text' : type} value={value} onChange={(event) => setValue(event.target.value)} />}</label>}
      <label className="form-label">Expiry / renewal date (optional)<input type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} /></label>
      {validationError && <p className="field-validation-error" role="alert">{validationError}</p>}
      <button className="save-form-button" onClick={() => {
        if (!label.trim()) { setValidationError('Enter a field label.'); return }
        if (type === 'radio' && options.length === 0) { setValidationError('Add at least one option.'); return }
        if (type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setValidationError('Enter a valid email address.'); return }
        if (type === 'url' && value) { try { new URL(value) } catch { setValidationError('Enter a valid URL including https://.'); return } }
        if (type === 'tel' && value && !/^[+()\d\s.-]{7,20}$/.test(value)) { setValidationError('Enter a valid phone number.'); return }
        setValidationError('')
        onSave(label.trim(), value.trim(), type, options, expiresOn)
      }}>Save field</button>
    </main>
  )
}
