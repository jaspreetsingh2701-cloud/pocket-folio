import { useLanguage } from '../i18n/language'
import { WalletPicker } from './WalletPicker'
import { CalendarClock, ChevronRight } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'
import { CardBadge } from './WalletUI'
import { documentDates } from './walletDisplay'

interface Props {
  cards: Wallet[]
  days: number
  onDays: (days: number) => void
  onOpen: (card: Wallet, section: Wallet, field: WalletField) => void
}
export function DocumentExpiry({ cards, days, onDays, onOpen }: Props) {
  const { t } = useLanguage()
  const dates = documentDates(cards)
  const horizon = days || 30
  const groups = [
    ['Expiring soon', dates.filter((d) => d.days >= 0 && d.days <= horizon)],
    ['Expired', dates.filter((d) => d.days < 0)],
    ['Valid', dates.filter((d) => d.days > horizon)],
  ] as const
  return (
    <>
      {!dates.length && (
        <p className="muted tw:mb-5">{t('Add an expiry date to a saved detail to see it here.')}</p>
      )}
      {groups.map(
        ([label, items]) =>
          !!items.length && (
            <section className="tw:mb-5" key={label}>
              <h2 className="tw:mb-2">{label}</h2>
              <div className="wallet-panel action-list">
                {items.map(({ card, section, field, date, days: left }) => (
                  <button
                    key={field.id}
                    className="answer-row"
                    onClick={() => onOpen(card, section, field)}
                  >
                    <CardBadge card={card} />
                    <span className="tw:flex-1">
                      <strong>{field.label}</strong>
                      <small>{new Date(date + 'T00:00:00').toLocaleDateString()}</small>
                    </span>
                    <small className={left < 0 ? 'danger' : ''}>
                      {left < 0
                        ? -left + ' days ago'
                        : left === 0
                          ? t('Today')
                          : left <= horizon
                            ? left + ' days left'
                            : t('Valid')}
                    </small>
                    <ChevronRight size={15} />
                  </button>
                ))}
              </div>
            </section>
          ),
      )}
      <WalletPicker
        label={t('Remind me before expiry')}
        icon={<CalendarClock size={16} />}
        value={days}
        onChange={onDays}
        options={[0, 7, 15, 30, 60].map((value) => ({
          value,
          label: value ? value + ' days' : 'Off',
        }))}
      />
    </>
  )
}
