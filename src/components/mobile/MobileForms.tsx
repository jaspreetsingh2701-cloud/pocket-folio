import { useState } from 'react'
import { Check, Plus, Sparkles } from 'lucide-react'
import { quickSets, wallets } from './mobileData'

interface Props { onGrabSet: (name: string) => void; onNotify: (message: string) => void }

const customFields = ['Full name', 'PAN', 'Aadhaar', 'Mobile', 'Address', 'Company', 'Joining date', 'Previous company', 'Last working day', 'Total CTC', 'Basic per month', 'HRA per month', 'Previous CTC', 'UAN', 'Old member ID', 'New member ID', 'IFSC']

export function MobileForms({ onGrabSet, onNotify }: Props) {
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>(['Full name', 'Mobile'])
  const [question, setQuestion] = useState('')
  const toggle = (field: string) => setPicked((current) => current.includes(field) ? current.filter((item) => item !== field) : [...current, field])
  return (
    <main className="mobile-content forms-screen">
      <div className="mobile-greeting"><span>MAKE IT REUSABLE</span><h1>Build your<br />form.</h1><p>Choose the details you need, once.</p></div>
      <section className="form-builder-card">
        <label className="form-label">Form name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Visa application" /></label>
        <div className="form-section-title">Tap the vault fields it needs <small>{picked.length} selected</small></div>
        <div className="field-chip-grid">{customFields.map((field) => <button key={field} className={picked.includes(field) ? 'field-chip chosen' : 'field-chip'} onClick={() => toggle(field)}>{picked.includes(field) && <Check size={14} />}{field}</button>)}</div>
        <label className="form-label custom-question">Add your own question<input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="e.g. Passport number" /></label>
        <button className="add-question" onClick={() => { if (!question.trim()) { onNotify('Enter a question first'); return } onNotify(`“${question}” added to this draft`); setQuestion('') }}><Plus size={16} /> Add question</button>
        <button className="save-form-button" onClick={() => onNotify(name.trim() && picked.length ? `${name} saved as a local UI draft` : 'Add a form name and at least one field')}>Save form <span>{picked.length} fields</span></button>
      </section>
      <section className="saved-sets"><div className="section-heading"><Sparkles size={17} /><h2>Ready-made sets</h2></div><p>Start with a common request.</p>{quickSets.map((set) => <button key={set.name} onClick={() => onGrabSet(set.name)}>{set.name}<span>{set.fields.length} fields</span></button>)}</section>
    </main>
  )
}
