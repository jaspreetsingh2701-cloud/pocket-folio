import { useLanguage } from '../i18n/language'
import { ArrowUpRight, CalendarPlus, ChevronRight, Plus } from 'lucide-react'
import { CardBadge, CardLink } from '../mobile/WalletUI'
import { eventEnd } from '../mobile/schedule'
import type { Wallet, ScheduleItem, FormTemplate } from '../mobile/mobileData'
import { CardSummary } from '../i18n/CardSummary'

export interface OverviewProps {
  name: string
  cards: Wallet[]
  recent: string[]
  upcoming: ScheduleItem[]
  now: number
  sets: FormTemplate[]
  onOpen: (card: Wallet, section?: Wallet) => void
  onAdd: () => void
  onAllCards: () => void
  onSchedule: () => void
  onSet: (id?: string) => void
}

export function CardRow({
  card,
  active,
  onOpen,
  caption,
}: {
  card: Wallet
  active?: boolean
  onOpen: () => void
  caption?: string
}) {
  const { hi } = useLanguage()
  return (
    <button
      className="desk-row"
      aria-label={hi ? card.title + ' खोलें' : 'Open ' + card.title}
      aria-current={active}
      onClick={onOpen}
    >
      <CardBadge card={card} />
      <span className="tw:min-w-0 tw:flex-1">
        <strong>{card.title}</strong>
        <small>{caption || <CardSummary card={card} />}</small>
      </span>
      <ChevronRight size={16} />
    </button>
  )
}

export function Overview({
  name,
  cards,
  recent,
  upcoming,
  now,
  sets,
  onOpen,
  onAdd,
  onAllCards,
  onSchedule,
  onSet,
}: OverviewProps) {
  const { t, hi } = useLanguage()
  const history = recent.flatMap((id) => cards.filter((card) => card.id === id))
  const remaining = cards.slice(3, 7)
  const events = upcoming
    .filter((event) => eventEnd(event) > now)
    .sort((a, b) => a.startsAt - b.startsAt)
    .slice(0, 2)
  return (
    <>
      <div className="desk-heading">
        <div>
          <h1>
            {t('Welcome back,')} {name}
          </h1>
          <small>
            {t('Your personal vault ·')} {cards.length}{' '}
            {cards.length === 1 ? t('card') : t('cards')}
          </small>
        </div>
        <button className="desk-primary" onClick={onAllCards}>
          <ArrowUpRight size={17} />
          {t('All cards')}
        </button>
      </div>
      <div className="desk-featured">
        {cards.slice(0, 3).map((card) => (
          <CardLink key={card.id} card={card} compact={false} onOpen={() => onOpen(card)} />
        ))}
        {cards.length < 3 && (
          <button className="desk-create" onClick={onAdd}>
            <Plus size={22} />
            {t('Add a card')}
          </button>
        )}
      </div>
      <div className="desk-panels">
        <section className="desk-panel">
          <h2>{history.length ? t('Recently opened') : t('More cards')}</h2>
          {(history.length ? history : remaining).map((card) => (
            <CardRow
              key={card.id}
              card={card}
              caption={card.category === card.title ? undefined : card.category}
              onOpen={() => onOpen(card)}
            />
          ))}
          {!history.length && !remaining.length && (
            <p className="desk-empty">{t('Cards you open will appear here for quick access.')}</p>
          )}
          <button className="desk-link" onClick={onAdd}>
            <Plus size={16} />
            {t('Add card')}
          </button>
        </section>
        <div className="tw:grid tw:min-w-0 tw:gap-4">
          <section className="desk-panel">
            <h2>{t('Coming up')}</h2>
            {events.map((event) => {
              const date = new Date(event.startsAt)
              return (
                <button key={event.id} className="desk-row" onClick={onSchedule}>
                  <time dateTime={date.toISOString()}>
                    {date.toLocaleString(hi ? 'hi-IN' : undefined, { month: 'short' })}
                    <b>{date.getDate()}</b>
                  </time>
                  <span>
                    <strong>{event.title}</strong>
                    <small>
                      {date.toLocaleTimeString(hi ? 'hi-IN' : undefined, {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {event.location && ' · ' + event.location}
                    </small>
                  </span>
                </button>
              )
            })}
            {!events.length && (
              <>
                <p className="desk-empty">{t('No upcoming appointments or reminders.')}</p>
                <button className="desk-link" onClick={onSchedule}>
                  <CalendarPlus size={16} />
                  {t('Open schedule')}
                </button>
              </>
            )}
          </section>
          <section className="desk-panel">
            <h2>{t('Grab a set')}</h2>
            <div className="desk-sets tw:flex tw:flex-wrap tw:gap-2">
              {sets.map((set) => (
                <button key={set.id} onClick={() => onSet(set.id)}>
                  {set.name}
                </button>
              ))}
              <button onClick={() => onSet()}>
                {sets.length ? t('All sets') : t('Choose a set')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
