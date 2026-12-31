import { limits } from './fieldLimits.ts'
import type { Wallet, WalletField } from './mobileData'

const day = 86400000
function role(label = '') {
  switch (label.trim().toLowerCase()) {
    case 'joining date':
    case 'start date':
      return 'start'
    case 'exit date':
    case 'last working day':
    case 'end date':
      return 'end'
    default:
      return ''
  }
}

// Older templates appended the end date after unrelated fields. Pair dates for
// display only, keeping saved field IDs and the order of the other rows intact.
export function detailRows(fields: WalletField[]): WalletField[][] {
  const starts = fields.filter((field) => role(field.label) === 'start')
  const ends = fields.filter((field) => role(field.label) === 'end')
  if (starts.length !== 1 || ends.length !== 1 || starts[0].section !== ends[0].section) {
    return fields.map((field) => [field])
  }

  const [start] = starts
  const [end] = ends
  return fields
    .filter((field) => field !== end)
    .map((field) => (field === start ? [start, end] : [field]))
}

export function moveDetailRow(fields: WalletField[], id: string, direction: -1 | 1) {
  const rows = detailRows(fields)
  const from = rows.findIndex((row) => row.some((field) => field.id === id))
  const to = from + direction
  if (from < 0 || !rows[to]) return fields
  const [row] = rows.splice(from, 1)
  rows.splice(to, 0, row)
  return rows.flat()
}

export function validateDetail(fields: WalletField[], draft: WalletField) {
  if (draft.label.trim().length > limits.label) return 'This label is too long.'
  if (!draft.value) return ''
  const label = draft.label.trim().toLowerCase()
  if (
    label === 'percentage' &&
    (!Number.isFinite(Number(draft.value)) || Number(draft.value) < 0 || Number(draft.value) > 100)
  )
    return 'Enter a percentage between 0 and 100.'
  if (
    draft.type === 'date' &&
    draft.expiresOn &&
    draft.expiresOn < draft.value &&
    (role(label) === 'start' || label === 'issue date')
  )
    return 'Expiry cannot be earlier than this date.'
  const key = role(label)
  if (!key) return ''
  const other = fields.find(
    (f) => f.id !== draft.id && f.value && role(f.label) === (key === 'start' ? 'end' : 'start'),
  )
  if (!other) return ''
  const [start, end] = key === 'start' ? [draft, other] : [other, draft]
  if (Date.parse(end.value) < Date.parse(start.value))
    return end.label + ' cannot be earlier than ' + start.label.toLowerCase() + '.'
  return ''
}

export function isEmployment(card: Wallet) {
  return (
    card.templateName === 'Employment' ||
    card.templateName === 'Career' ||
    card.fields.some((f) => f.label.toLowerCase() === 'joining date')
  )
}

function period(card: Wallet) {
  const date = (key: string) => card.fields.find((f) => role(f.label) === key)?.value
  const start = Date.parse(date('start') ?? '')
  const end = date('end')
  return { card, start, end: end ? Date.parse(end) : Infinity }
}

// Dates include the last day worked. Use UTC date-only values to ignore DST.
export type TimelineNote = { kind: 'gap' | 'overlap'; message: string }

export function timelineNote(card: Wallet, cards: Wallet[]): TimelineNote | undefined {
  const employment = isEmployment(card)
  const education = card.templateName === 'School' || card.templateName === 'College'
  if (!employment && !education) return
  const current = period(card)
  if (!Number.isFinite(current.start) || current.end < current.start) return
  const other = cards
    .flatMap((c) => [c, ...(c.subcards ?? [])])
    .filter(
      (c) =>
        c.id !== card.id && (employment ? isEmployment(c) : c.templateName === card.templateName),
    )
    .map(period)
    .filter((p) => Number.isFinite(p.start) && p.end >= p.start)
  const overlap = other.find((p) => p.start <= current.end && current.start <= p.end)
  if (overlap)
    return {
      kind: 'overlap',
      message:
        'Dates overlap with ' +
        overlap.card.title +
        '. Check both records or keep them if intentional.',
    }
  if (!employment) return
  const before = other.filter((p) => p.end < current.start).sort((a, b) => b.end - a.end)[0]
  const after = other.filter((p) => p.start > current.end).sort((a, b) => a.start - b.start)[0]
  const gap = before ? (current.start - before.end) / day - 1 : 0
  if (gap > 0)
    return {
      kind: 'gap',
      message:
        gap + (gap === 1 ? ' day' : ' days') + ' between ' + before.card.title + ' and this job.',
    }
  if (after && after.start - current.end > day) {
    const days = (after.start - current.end) / day - 1
    return {
      kind: 'gap',
      message: days + (days === 1 ? ' day' : ' days') + ' before ' + after.card.title + '.',
    }
  }
}

export function checkTimelineChange(card: Wallet, cards: Wallet[], field: WalletField) {
  if (!role(field.label) || !field.value) return
  const fields = card.fields.map((f) => (f.id === field.id ? field : f))
  return timelineNote({ ...card, fields }, cards)?.message
}
