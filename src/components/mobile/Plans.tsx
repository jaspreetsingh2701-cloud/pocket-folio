import { Check, Cloud, HardDrive, Sparkles } from 'lucide-react'
import { useLanguage } from '../i18n/language'
import './plans.css'

const plans = [
  {
    name: 'Free',
    icon: HardDrive,
    description: 'Use your vault offline on this device and export encrypted backups.',
  },
  {
    name: 'Premium',
    icon: Cloud,
    description: 'Encrypted sync across your devices with 30 days of version history.',
  },
  {
    name: 'AI Pro',
    icon: Sparkles,
    description: 'Everything in Premium, plus duplicate checks and optional document Q&A.',
  },
]

export function Plans() {
  const { t } = useLanguage()
  return (
    <div className="plan-options">
      {plans.map(({ name, icon: Icon, description }) => (
        <article key={name}>
          <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
            <Icon size={19} />
            <h3>{t(name)}</h3>
            <span>
              {name === 'Free' ? (
                <>
                  <Check size={14} />
                  {t('Current plan')}
                </>
              ) : (
                t('Coming soon')
              )}
            </span>
          </div>
          <p>{t(description)}</p>
        </article>
      ))}
    </div>
  )
}
