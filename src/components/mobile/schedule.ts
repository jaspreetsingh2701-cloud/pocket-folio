import type { ScheduleItem, WalletField } from './mobileData'

const minute = 60_000

export function localTime(timestamp: number) {
  const offset = new Date(timestamp).getTimezoneOffset()
  return new Date(timestamp - offset * minute).toISOString().slice(0, 16)
}

export function eventEnd(event: ScheduleItem) {
  return event.startsAt + event.duration * minute
}

export function isDue(event: ScheduleItem, now: number) {
  return now >= event.startsAt - event.alertMinutes * minute && now < eventEnd(event)
}

export function conflicts(items: ScheduleItem[], candidate: ScheduleItem) {
  return items.filter(
    (item) =>
      item.id !== candidate.id &&
      item.startsAt < eventEnd(candidate) &&
      candidate.startsAt < eventEnd(item),
  )
}

export function isLocationField(field: Pick<WalletField, 'sensitive' | 'label' | 'type'>) {
  return (
    !field.sensitive &&
    !['password', 'email', 'tel'].includes(field.type ?? '') &&
    !/e-?mail/i.test(field.label) &&
    /\b(address|location|place|maps link)\b/i.test(field.label)
  )
}

export function isLocation(field: WalletField) {
  return isLocationField(field) && Boolean(field.value.trim())
}

const mapsLink =
  /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|(?:www\.)?google\.com\/maps\/|maps\.google\.com\/)\S+$/i

// Maps sometimes copies a place name and a link on separate lines.
export function sharedPlace(text: string, linkOnly = false) {
  const value = text.trim()
  const link = value.split(/\s+/).find((part) => mapsLink.test(part))
  if (link) return link.length <= 500 ? link : ''
  if (linkOnly || value.length > 500 || /:\/\//.test(value)) return ''
  return value
}

export function mapsUrl(place: string) {
  const query = place.trim()
  if (mapsLink.test(query)) return query
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
}

function timestamp(time: number) {
  return new Date(time)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
}

export function calendarUrl(item: ScheduleItem, provider: 'google' | 'outlook') {
  const end = eventEnd(item)
  const url = new URL(
    provider === 'google'
      ? 'https://calendar.google.com/calendar/r/eventedit'
      : 'https://outlook.live.com/calendar/0/deeplink/compose',
  )
  const params = url.searchParams
  if (provider === 'google') {
    params.set('action', 'TEMPLATE')
    params.set('text', item.title)
    params.set('dates', timestamp(item.startsAt) + '/' + timestamp(end))
  } else {
    params.set('path', '/calendar/action/compose')
    params.set('rru', 'addevent')
    params.set('subject', item.title)
    params.set('startdt', new Date(item.startsAt).toISOString())
    params.set('enddt', new Date(end).toISOString())
  }
  if (item.location) params.set('location', item.location)
  return url.href
}

function escapeText(text: string) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&')
}

// iCalendar folds by UTF-8 octet count, without splitting a character.
function fold(line: string) {
  const encoder = new TextEncoder()
  let bytes = 0
  let output = ''
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      output += '\r\n '
      bytes = 1
    }
    output += char
    bytes += size
  }
  return output
}

export function calendarFile(item: ScheduleItem) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pocket Vault//Schedule//EN',
    'BEGIN:VEVENT',
    'UID:' + escapeText(item.id) + '@pocket-vault.local',
    'DTSTAMP:' + timestamp(Date.now()),
    'DTSTART:' + timestamp(item.startsAt),
    'DTEND:' + timestamp(eventEnd(item)),
    'SUMMARY:' + escapeText(item.title),
    ...(item.location ? ['LOCATION:' + escapeText(item.location)] : []),
    'CLASS:PRIVATE',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT' + item.alertMinutes + 'M',
    'DESCRIPTION:Reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}

export function downloadEvent(item: ScheduleItem) {
  const blob = new Blob([calendarFile(item)], { type: 'text/calendar;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'pocket-vault-event.ics'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
