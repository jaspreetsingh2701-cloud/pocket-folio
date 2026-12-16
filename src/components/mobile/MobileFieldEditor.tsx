import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props { field?: WalletField; onSave: (label: string, value: string) => void; onCancel: () => void }

export function MobileFieldEditor({ field, onSave, onCancel }: Props) {
  const [label, setLabel] = useState(field?.label ?? '')
  const [value, setValue] = useState(field?.value ?? '')
  return (
    <main className="mobile-content field-editor-screen">
      <div className="editor-heading"><button onClick={onCancel} aria-label="Go back"><ArrowLeft size={18} /></button><h1>{field ? 'Edit value' : 'Add a value'}</h1></div>
      <label className="form-label">Label<input autoFocus value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Passport number" /></label>
      <label className="form-label field-value-input">Value<textarea value={value} onChange={(event) => setValue(event.target.value)} placeholder="Enter the value" rows={3} /></label>
      <button className="save-form-button" onClick={() => label.trim() && onSave(label.trim(), value.trim())}>Save value</button>
    </main>
  )
}
