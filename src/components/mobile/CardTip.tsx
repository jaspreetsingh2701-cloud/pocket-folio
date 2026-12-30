import { useState } from 'react'
import { Lightbulb, X } from 'lucide-react'
import { useLanguage } from '../i18n/language'
import type { Wallet } from './mobileData'

const tips: Record<string, string> = {
  Finance: 'Another bank account? Choose Add linked card under ⋯.',
  School: 'Another school? Choose Add linked card under ⋯.',
  College: 'Another course? Choose Add linked card under ⋯.',
  Vehicle: 'Another vehicle? Choose Add linked card under ⋯.',
}
export function CardTip({ card, employment }: { card: Wallet; employment: boolean }) {
  const { t } = useLanguage()
  const key = 'pocket-vault-tip-' + (employment ? 'employment' : card.templateName)
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === 'hidden'
    } catch {
      return false
    }
  })
  const tip = employment
    ? 'Previous employer? Choose ⋯ → Add linked card → Copy template.'
    : tips[card.templateName ?? '']
  if (!tip || hidden || typeof tip !== 'string') return null
  function dismiss() {
    setHidden(true)
    try {
      localStorage.setItem(key, 'hidden')
    } catch {
      /* In-memory dismissal still works. */
    }
  }
  return (
    <aside className="card-inline-tip">
      <Lightbulb size={16} aria-hidden />
      <span>{t(tip)}</span>
      <button onClick={dismiss} aria-label={t('Dismiss tip')}>
        <X size={16} />
      </button>
    </aside>
  )
}
