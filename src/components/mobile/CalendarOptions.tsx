import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { CalendarDays, CalendarPlus, Download, ExternalLink } from 'lucide-react'
import { calendarUrl, downloadEvent, eventEnd } from './schedule'
import type { ScheduleItem } from './mobileData'
import { WalletSheet } from './WalletSheet'

type CalendarDraft = Pick<ScheduleItem, 'title' | 'location' | 'startsAt'> & { endsAt: number }
const deviceCalendar = registerPlugin<{ open(draft: CalendarDraft): Promise<void> }>(
  'DeviceCalendar',
)

export function CalendarOptions({ item, onClose }: { item: ScheduleItem; onClose: () => void }) {
  const { t } = useLanguage()
  const [error, setError] = useState('')
  async function openDeviceCalendar() {
    const { title, location, startsAt } = item
    try {
      await deviceCalendar.open({ title, location, startsAt, endsAt: eventEnd(item) })
      onClose()
    } catch {
      setError('Could not open the phone calendar. Choose another option below.')
    }
  }
  return (
    <WalletSheet title={t('Add to calendar')} onClose={onClose}>
      <p className="muted tw:mb-4">
        {t('Open a draft with the title, time and location. Check the reminder')}{' '}
        {item.alertMinutes ? '(' + item.alertMinutes + ' min before)' : t('(at start time)')}{' '}
        {t('and save it in your calendar.')}
      </p>
      <div className="wallet-panel action-list">
        {Capacitor.isPluginAvailable('DeviceCalendar') && (
          <button onClick={openDeviceCalendar}>
            <CalendarPlus size={18} />
            {t('Phone calendar')}
          </button>
        )}
        {(['google', 'outlook'] as const).map((provider) => (
          <a
            key={provider}
            href={calendarUrl(item, provider)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <CalendarDays size={18} />
            {provider === 'google' ? 'Google Calendar' : 'Outlook Calendar'}
            <ExternalLink className="tw:ml-auto" size={16} />
          </a>
        ))}
        <button
          onClick={() => {
            downloadEvent(item)
            onClose()
          }}
        >
          <Download size={18} />
          {t('Download .ics')}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="muted tw:text-sm tw:mt-4">
        {t(
          'The calendar or downloaded file holds a separate copy outside your vault. Later edits won’t sync.',
        )}{' '}
      </p>
    </WalletSheet>
  )
}
