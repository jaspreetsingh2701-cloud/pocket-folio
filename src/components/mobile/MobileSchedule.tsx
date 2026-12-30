import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useConfirmation } from './useConfirmation'
import { useState } from 'react'
import { Bell, CalendarPlus, CalendarDays, MapPin, Pencil, Trash2 } from 'lucide-react'
import type { ScheduleItem, Wallet, WalletField } from './mobileData'
import { conflicts, eventEnd, isDue, isLocation, localTime, mapsUrl } from './schedule'
import { CalendarOptions } from './CalendarOptions'
import { LocationPicker } from './LocationPicker'
import { makeId } from './walletRecords'
import { PageHeader, IconButton } from './WalletUI'
import { WalletSheet } from './WalletSheet'
import { WalletPicker } from './WalletPicker'

type Props = {
  items: ScheduleItem[]
  cards: Wallet[]
  now: number
  initialCard?: Wallet
  initialItem?: WalletField
  onChange: (items: ScheduleItem[]) => void
  onBack: () => void
  onOpen: (card: Wallet, child?: Wallet, field?: WalletField) => void
}

const alerts = [
  { value: 0, label: 'At start time' },
  { value: 10, label: '10 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
]

function newItem(card?: Wallet): ScheduleItem {
  return {
    id: makeId(),
    title: '',
    kind: 'Appointment',
    cardId: card?.id,
    startsAt: Math.ceil((Date.now() + 3600000) / 900000) * 900000,
    duration: 30,
    alertMinutes: 10,
    location: '',
  }
}

function formatTime(time: number) {
  return new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function Schedule({
  items,
  cards,
  now,
  initialCard,
  initialItem,
  onBack,
  onChange,
  onOpen,
}: Props) {
  const { t } = useLanguage()
  const ask = useConfirmation()
  const [editing, setEditing] = useState<ScheduleItem | null>(() => {
    if (!initialCard) return null
    const draft = newItem(initialCard)
    if (!initialItem) return draft
    return (
      items.find(
        (item) =>
          item.cardId === initialCard.id &&
          item.listItemId === initialItem.id &&
          eventEnd(item) > now,
      ) ?? {
        ...draft,
        kind: 'Reminder',
        title: initialItem.value.slice(0, 100),
        listItemId: initialItem.id,
        alertMinutes: 0,
        duration: 1,
      }
    )
  })
  const [exporting, setExporting] = useState<ScheduleItem>()
  const [savedId, setSavedId] = useState<string>()
  const saved = items.find((item) => item.id === savedId)
  const [past, setPast] = useState(false)
  const entries = cards.flatMap((parent) =>
    [parent, ...(parent.subcards ?? [])].map((card) => ({ card, parent })),
  )
  const visible = items
    .filter((item) => (past ? eventEnd(item) <= now : eventEnd(item) > now))
    .sort((a, b) => (past ? b.startsAt - a.startsAt : a.startsAt - b.startsAt))
  return (
    <main className="mobile-content">
      <PageHeader
        title={t('Schedule')}
        onBack={onBack}
        action={
          <button className="soft-button" onClick={() => setEditing(newItem())}>
            <CalendarPlus size={17} /> {t('Add event')}
          </button>
        }
      />
      {saved && !past && eventEnd(saved) > now && (
        <div className="wallet-panel tw:mb-4" role="status">
          <div className="tw:pt-3">
            <p>
              “{saved.title}
              {t('” saved in Pocket Vault.')}
            </p>
            <small>{t('For phone alerts, save a copy in your calendar.')}</small>
            <div className="tw:flex tw:gap-4 tw:my-2">
              <button
                className="soft-button"
                onClick={() => {
                  setExporting(saved)
                  setSavedId(undefined)
                }}
              >
                <CalendarPlus size={16} />
                {t('Add to calendar')}
              </button>
              <button className="text-action" onClick={() => setSavedId(undefined)}>
                {t('Later')}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="tw:flex tw:gap-3 tw:mb-4">
        {['Upcoming', 'Past'].map((label, index) => (
          <button
            key={label}
            aria-pressed={past === Boolean(index)}
            className={past === Boolean(index) ? 'soft-button' : 'text-action'}
            onClick={() => setPast(Boolean(index))}
          >
            {label}
          </button>
        ))}
      </div>
      {!visible.length && (
        <section className="wallet-panel">
          <div className="tw:py-6 tw:text-center">
            <CalendarDays className="tw:mx-auto tw:mb-3" />
            <h2>{past ? t('No past events') : t('Nothing scheduled')}</h2>
            {!past && (
              <p className="muted tw:mt-2">
                {t(
                  'Add an appointment or reminder here, or open a card and choose Schedule from its menu.',
                )}{' '}
              </p>
            )}
          </div>
        </section>
      )}
      {visible.map((item) => {
        const linked = entries.find(({ card }) => card.id === item.cardId)
        return (
          <article key={item.id} className="wallet-panel tw:mb-3">
            <div className="tw:py-4 tw:grid tw:grid-cols-1 tw:gap-2 tw:wrap-anywhere">
              <div className="tw:flex tw:gap-2 tw:items-center">
                <div className="tw:flex-1 tw:min-w-0">
                  <small className="card-kicker">
                    {item.kind}
                    {isDue(item, now) && ' · Due now'}
                  </small>
                  <h2>{item.title}</h2>
                </div>
                <IconButton label={'Edit ' + item.title} onClick={() => setEditing(item)}>
                  <Pencil size={16} />
                </IconButton>
                <IconButton
                  label={'Delete ' + item.title}
                  onClick={async () => {
                    const accepted = await ask({
                      title: `Delete ${item.kind.toLowerCase()}?`,
                      message: `“${item.title}” on ${formatTime(item.startsAt)} will be removed from Pocket Vault. Copies in your calendar will stay there.`,
                      action: 'Delete',
                      destructive: true,
                    })
                    if (accepted) onChange(items.filter((entry) => entry.id !== item.id))
                  }}
                >
                  <Trash2 size={16} />
                </IconButton>
              </div>
              <strong>{formatTime(item.startsAt)}</strong>
              <small className="muted tw:flex tw:gap-2 tw:items-center">
                <Bell size={15} />
                {alerts.find((a) => a.value === item.alertMinutes)?.label}
                {item.kind === 'Appointment' && ' · ' + item.duration + ' min'}
              </small>
              {linked && (
                <button
                  className="text-action tw:justify-self-start"
                  onClick={() =>
                    onOpen(
                      linked.parent,
                      linked.card,
                      linked.card.fields.find((field) => field.id === item.listItemId),
                    )
                  }
                >
                  {t('Open')} {linked.card.title}
                </button>
              )}
              {item.location && (
                <a
                  className="text-action tw:min-w-0 tw:justify-self-start tw:text-left"
                  href={mapsUrl(item.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MapPin size={16} className="tw:shrink-0" />
                  <span>
                    {item.location.startsWith('https://')
                      ? t('Open selected place in Google Maps')
                      : 'Google Maps · ' + item.location}
                  </span>
                </a>
              )}
              {!past && item.id !== savedId && (
                <button className="soft-button tw:mt-1" onClick={() => setExporting(item)}>
                  {t('Add to calendar')}
                </button>
              )}
            </div>
          </article>
        )
      })}
      <p className="muted tw:mt-4 tw:text-sm">
        {t(
          'Times use this device’s time zone. For phone alerts, add the event to your calendar and check its reminder.',
        )}{' '}
      </p>
      {editing && (
        <EventEditor
          now={now}
          item={editing}
          items={items}
          cards={entries.map((e) => e.card)}
          onClose={() => setEditing(null)}
          onSave={(event) => {
            onChange([...items.filter((i) => i.id !== event.id), event])
            setSavedId(event.id)
            setPast(eventEnd(event) <= now)
            window.scrollTo(0, 0)
            setEditing(null)
          }}
        />
      )}
      {exporting && <CalendarOptions item={exporting} onClose={() => setExporting(undefined)} />}
    </main>
  )
}

function EventEditor({
  item,
  items,
  cards,
  onClose,
  onSave,
  now,
}: {
  now: number
  item: ScheduleItem
  items: ScheduleItem[]
  cards: Wallet[]
  onClose: () => void
  onSave: (value: ScheduleItem) => void
}) {
  const { t } = useLanguage()
  const [draft, setDraft] = useState(item)
  const [when, setWhen] = useState(localTime(item.startsAt))
  const [error, setError] = useState('')
  const update = (patch: Partial<ScheduleItem>) => setDraft((current) => ({ ...current, ...patch }))
  const startsAt = new Date(when).getTime()
  const event = {
    ...draft,
    startsAt,
    title: draft.title.trim(),
    location: draft.location.trim(),
    duration: draft.kind === 'Reminder' ? 1 : draft.duration,
  }
  const conflict = conflicts(items, event)[0]
  const card = cards.find((c) => c.id === draft.cardId)
  const addresses = card?.fields.filter((f) => isLocation(f) && f.value.length <= 500)
  return (
    <WalletSheet
      title={items.some((i) => i.id === item.id) ? t('Edit event') : t('New event')}
      onClose={onClose}
    >
      <form
        className="tw:grid tw:grid-cols-1 tw:gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!event.title) return setError('Enter a title.')
          if (!Number.isFinite(startsAt) || localTime(startsAt) !== when || startsAt <= now)
            return setError('Choose a future date and time.')
          onSave(event)
        }}
      >
        <WalletPicker
          label={t('Type')}
          options={[
            { label: 'Appointment', value: 'Appointment' },
            { label: 'Reminder', value: 'Reminder' },
          ]}
          value={draft.kind}
          onChange={(kind) =>
            update({
              kind,
              listItemId:
                kind === 'Reminder' && draft.cardId === item.cardId ? item.listItemId : undefined,
              duration: draft.duration === 1 ? 30 : draft.duration,
            })
          }
        />
        <label className="form-label">
          {t('Title')}{' '}
          <input
            required
            maxLength={limits.appointment}
            placeholder={t('e.g. Check-up')}
            value={draft.title}
            onChange={(e) => update({ title: e.target.value })}
          />
        </label>
        <label className="form-label">
          {t('Date and time')}{' '}
          <input
            type="datetime-local"
            required
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </label>
        {draft.kind === 'Appointment' && (
          <WalletPicker
            label={t('Duration')}
            value={draft.duration}
            onChange={(duration) => update({ duration })}
            options={[15, 30, 45, 60, 90, 120].map((value) => ({
              value,
              label: value + ' minutes',
            }))}
          />
        )}
        {conflict && (
          <p role="alert" className="field-validation-error">
            {t('Overlaps “')}
            {conflict.title}
            {t('” at')} {formatTime(conflict.startsAt)}
            {t('. You can keep both.')}
          </p>
        )}
        <WalletPicker
          label={t('Reminder time')}
          value={draft.alertMinutes}
          onChange={(alertMinutes) => update({ alertMinutes })}
          options={alerts}
        />
        {startsAt > now && startsAt - draft.alertMinutes * 60000 <= now && (
          <p role="alert">{t('This alert time has passed. Choose a shorter notice.')}</p>
        )}
        <WalletPicker
          label={t('Linked card')}
          value={card?.id ?? ''}
          options={[
            { value: '', label: 'None' },
            ...cards.map((c) => ({ value: c.id, label: c.title })),
          ]}
          onChange={(id) =>
            update({
              cardId: id || undefined,
              listItemId: id === item.cardId ? item.listItemId : undefined,
            })
          }
        />
        <label className="form-label">
          {t('Location (optional)')}{' '}
          <input
            maxLength={limits.address}
            value={draft.location}
            onChange={(e) => update({ location: e.target.value })}
            placeholder={t('Place, address or Maps link')}
          />
        </label>
        {addresses?.map((f) => (
          <button
            type="button"
            className="text-action"
            key={f.id}
            onClick={() => update({ location: f.value })}
          >
            {t('Use')} {f.label}
          </button>
        ))}
        <LocationPicker value={draft.location} onChange={(location) => update({ location })} />
        <small className="muted">
          {t(
            'Saving records this event in your vault only. Add it to your calendar for alerts.',
          )}{' '}
        </small>
        {error && (
          <p role="alert" className="field-validation-error">
            {error}
          </p>
        )}
        <button className="primary-action">{t('Save event')}</button>
      </form>
    </WalletSheet>
  )
}
