import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { Pencil, Plus, X } from 'lucide-react'
import type { FormTemplate, Wallet, WalletField } from './mobileData'

import { CardBadge, PageHeader } from './WalletUI'
import { visibleFields } from './walletDisplay'

interface Props {
  cards: Wallet[]
  initialForm?: FormTemplate
  onNotify: (message: string) => void
  onSave: (form: FormTemplate) => void
  onBack: () => void
}

export function MobileForms({ cards, initialForm, onNotify, onSave, onBack }: Props) {
  const { t } = useLanguage()
  const groups = cards
    .flatMap((card) => [card, ...(card.subcards ?? [])])
    .map((card) => ({ ...card, fields: visibleFields(card.fields) }))
    .filter((card) => card.fields.length)
  const fields = groups.flatMap((group) => group.fields)
  const [name, setName] = useState(() => initialForm?.name ?? '')
  const [picked, setPicked] = useState<string[]>(
    () => initialForm?.fieldIds.filter((id) => fields.some((field) => field.id === id)) ?? [],
  )
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [customQuestions, setCustomQuestions] = useState<WalletField[]>(
    () => initialForm?.customFields ?? [],
  )
  const toggle = (fieldId: string) =>
    setPicked((current) =>
      current.includes(fieldId)
        ? current.filter((item) => item !== fieldId)
        : [...current, fieldId],
    )
  const addQuestion = () => {
    if (!question.trim() || !answer.trim()) {
      onNotify('Enter a question and answer first')
      return
    }
    const id =
      globalThis.crypto?.randomUUID?.() ??
      `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setCustomQuestions((current) => [
      ...current,
      { id, label: question.trim(), value: answer.trim() },
    ])
    setQuestion('')
    setAnswer('')
    onNotify('Question added to this set')
  }
  const saveForm = () => {
    if (!name.trim()) {
      onNotify('Enter a set name')
      return
    }
    if (!picked.length && !customQuestions.length) {
      onNotify('Choose at least one field')
      return
    }
    const id =
      initialForm?.id ??
      globalThis.crypto?.randomUUID?.() ??
      `form-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    onSave({
      ...initialForm,
      id,
      name: name.trim(),
      fieldIds: picked,
      customFields: customQuestions,
    })
  }

  return (
    <main className="mobile-content">
      <PageHeader
        title={initialForm ? t('Edit set') : t('Create a set')}
        onBack={onBack}
        action={
          <button className="text-action" onClick={onBack}>
            {t('Cancel')}
          </button>
        }
      />
      <label className="tw:relative tw:block">
        <input
          maxLength={limits.setName}
          aria-label={t('Set name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('Set name, e.g. Hotel check-in')}
        />
        <Pencil className="tw:absolute tw:top-5 tw:right-4 tw:pointer-events-none" size={16} />
      </label>
      <div className="section-heading">
        <h2>{t('Choose details')}</h2>
        <span className="muted" aria-live="polite">
          {picked.length + customQuestions.length} {t('selected')}
        </span>
      </div>
      <div className="set-fields tw:grid tw:gap-4">
        {groups.map((group) => (
          <section className="wallet-panel form-group" key={group.id}>
            <h3 className="tw:flex tw:items-center tw:gap-3">
              <CardBadge card={group} />
              {group.title}
            </h3>
            {group.fields.map((field) => (
              <label className="tw:flex tw:items-center tw:justify-between tw:gap-2" key={field.id}>
                {field.listItem ? field.value : field.label}
                <input
                  type="checkbox"
                  checked={picked.includes(field.id)}
                  onChange={() => toggle(field.id)}
                />
              </label>
            ))}
          </section>
        ))}
        {customQuestions.map((field) => (
          <div className="wallet-panel data-row tw:justify-between" key={field.id}>
            <div>
              <strong>{field.label}</strong>
              <small className="tw:block">{field.value}</small>
            </div>
            <button
              aria-label={`Remove ${field.label}`}
              onClick={() =>
                setCustomQuestions((current) => current.filter((item) => item.id !== field.id))
              }
            >
              <X size={16} />
            </button>
          </div>
        ))}
        <details className="wallet-panel">
          <summary>{t('Add your own question')}</summary>
          <div className="tw:grid tw:gap-3 tw:pb-4">
            <label className="form-label">
              {t('Question')}{' '}
              <input
                maxLength={limits.label}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>
            <label className="form-label">
              {t('Answer')}{' '}
              <input
                maxLength={limits.value.input}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </label>
            <button className="add-question" onClick={addQuestion}>
              <Plus size={16} /> {t('Add question')}
            </button>
          </div>
        </details>
      </div>
      <div className="detail-action">
        <button className="primary-action" onClick={saveForm}>
          {initialForm ? t('Save changes') : t('Save set')}
        </button>
      </div>
    </main>
  )
}
