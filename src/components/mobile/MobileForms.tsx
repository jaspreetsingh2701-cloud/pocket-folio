import { useState } from 'react'
import { ArrowLeft, Check, Plus, X } from 'lucide-react'
import type { FormTemplate, WalletField } from './mobileData'

interface Props { fields: WalletField[]; initialForm?: FormTemplate; onNotify: (message: string) => void; onSave: (form: FormTemplate) => void; onBack: () => void }

export function MobileForms({ fields, initialForm, onNotify, onSave, onBack }: Props) {
  const [name, setName] = useState(() => initialForm?.name ?? '')
  const [picked, setPicked] = useState<string[]>(() => initialForm?.fieldIds ?? fields.filter((field) => ['Full name', 'Mobile'].includes(field.label)).map((field) => field.id))
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [customQuestions, setCustomQuestions] = useState<WalletField[]>(() => initialForm?.customFields ?? [])
  const toggle = (fieldId: string) => setPicked((current) => current.includes(fieldId) ? current.filter((item) => item !== fieldId) : [...current, fieldId])
  const addQuestion = () => {
    if (!question.trim() || !answer.trim()) { onNotify('Enter a question and answer first'); return }
    const id = globalThis.crypto?.randomUUID?.() ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setCustomQuestions((current) => [...current, { id, label: question.trim(), value: answer.trim() }])
    setQuestion('')
    setAnswer('')
    onNotify('Question added to this form')
  }
  const fieldGroups: Array<{ title: string; fields: WalletField[] }> = [
    { title: 'ID', fields: fields.filter((field) => /name|email|mobile|phone|pan|aadhaar|passport|license|voter|address|birth/.test(field.label.toLowerCase())) },
    { title: 'Work', fields: fields.filter((field) => /company|employer|joining|exit|designation|work|office|employee|member/.test(field.label.toLowerCase())) },
    { title: 'Pay', fields: fields.filter((field) => /salary|ctc|pay|bank|uan|epf|pf|account|tax/.test(field.label.toLowerCase())) },
  ]
  const groupedIds = new Set(fieldGroups.flatMap((group) => group.fields.map((field) => field.id)))
  const otherFields = fields.filter((field) => !groupedIds.has(field.id))
  if (otherFields.length) fieldGroups.push({ title: 'Other', fields: otherFields })
  const saveForm = () => {
    if (!name.trim()) { onNotify('Enter a form name'); return }
    if (!picked.length && !customQuestions.length) { onNotify('Choose at least one field'); return }
    const id = initialForm?.id ?? (globalThis.crypto?.randomUUID?.() ?? `form-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    onSave({ id, name: name.trim(), fieldIds: picked, customFields: customQuestions })
  }
  return (
    <main className="mobile-content forms-screen">
      <section className="form-builder-card">
        <div className="form-builder-heading"><button onClick={onBack} aria-label="Back to wallet"><ArrowLeft size={17} /></button><div><span>CREATE A QUICK ACTION</span><h1>{initialForm ? 'Edit saved form' : 'Build Your Form'}</h1></div><small>＋ Add fields</small></div>
        <label className="form-label form-name"><input aria-label="Form name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Form name, e.g. Visa application" /></label>
        <div className="form-section-title">Tap the vault fields it needs</div>
        {fieldGroups.filter((group) => group.fields.length).map((group) => <section className="mockup-form-group" key={group.title}><h2>{group.title}</h2><div className="field-chip-grid">{group.fields.map((field) => <button key={field.id} className={picked.includes(field.id) ? 'field-chip chosen' : 'field-chip'} onClick={() => toggle(field.id)}>{picked.includes(field.id) && <Check size={14} />}{field.label}</button>)}</div></section>)}
        <label className="form-label custom-question">Add your own question<input aria-label="Add your own question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Question, e.g. Passport number" /></label>
        <label className="form-label answer-field"><span>Your answer</span><input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Your answer" /></label>
        <button className="add-question" onClick={addQuestion}><Plus size={16} /> Add question</button>
        {customQuestions.map((field) => <div className="custom-question-row" key={field.id}><span><strong>{field.label}</strong><small>{field.value}</small></span><button aria-label={`Remove ${field.label}`} onClick={() => setCustomQuestions((current) => current.filter((item) => item.id !== field.id))}><X size={15} /></button></div>)}
        <div className="choose-fields-hint">Choose at least one field</div>
        <button className="save-form-button" onClick={saveForm}>{initialForm ? 'Save changes' : 'Save form'} <span>{picked.length + customQuestions.length} fields</span></button>
      </section>
    </main>
  )
}
