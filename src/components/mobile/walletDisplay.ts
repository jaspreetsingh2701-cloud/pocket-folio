import { detailRows } from './timeline.ts'
import type { Wallet, WalletField } from './mobileData'

export const cardColours = {
  sky: 'Teal',
  pink: 'Rose',
  yellow: 'Gold',
  mint: 'Forest',
  blue: 'Navy',
  lavender: 'Plum',
}

export function detailCount(count: number) {
  if (!count) return 'Ready to fill'
  return count === 1 ? '1 detail' : `${count} details`
}

export function visibleFields(fields: WalletField[]) {
  const hasUan = fields.some((field) => field.id === 'has-uan' && field.value === 'Yes')
  const visible = fields.filter((field) => field.id !== 'member-id' || hasUan)
  return detailRows(visible).flat()
}

export function cardCount(card: Wallet) {
  return visibleFields(card.fields).length + (card.subcards?.length ?? 0)
}

const payFields = new Set(['ctc', 'fixed', 'variable', 'last-drawn-salary'])

export function displayValue(field: WalletField, reveal = false) {
  if (!field.value) return '—'
  if (reveal) return field.value
  if (field.type === 'password') return '••••••'
  if (!field.sensitive) return field.value
  if (payFields.has(field.id) || /\p{Sc}/u.test(field.value)) return '••••••'
  const compact = field.value.replace(/\s/g, '')
  return compact.length <= 4 ? '••••' : '•••• ' + compact.slice(-4)
}
export const pinLimit = 3

export function activeCards(cards: Wallet[]) {
  return cards
    .filter((card) => !card.archived && !card.deletedAt)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
}

export function limitPins(cards: Wallet[]) {
  let count = 0
  return cards.map((card) =>
    card.pinned && (card.archived || card.deletedAt || ++count > pinLimit)
      ? { ...card, pinned: false }
      : card,
  )
}

export function changePin(cards: Wallet[], id: string, replace?: string) {
  const target = cards.find((card) => card.id === id && !card.deletedAt && !card.archived)
  if (!target) return cards
  const pinned = activeCards(cards).filter((card) => card.pinned)
  if (!target.pinned && pinned.length >= pinLimit && !pinned.some((card) => card.id === replace))
    return cards
  return cards.map((card) =>
    card.id === id || card.id === replace
      ? { ...card, pinned: card.id === id && !target.pinned }
      : card,
  )
}

export function hasDetail(field: WalletField) {
  return Boolean(field.value.trim() || field.attachments?.length)
}

export function listProgress(fields: WalletField[]) {
  return fields.length
    ? `${fields.filter((item) => item.listItem?.checked).length} of ${fields.length} checked`
    : 'Ready for your first item'
}

export function cardSummary(card: Wallet) {
  if (card.list) return listProgress(card.fields)
  const children = card.subcards?.length ?? 0
  const count = visibleFields(card.fields).filter(hasDetail).length
  return [
    count || !children ? detailCount(count) : '',
    children ? children + (children === 1 ? ' linked card' : ' linked cards') : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

// Phone prefixes and URLs keep their order inside Arabic and Urdu screens.
export function valueDirection(type: WalletField['type']) {
  return type === 'tel' || type === 'email' || type === 'url' ? 'ltr' : 'auto'
}

export function isPrivate(field: WalletField) {
  return Boolean(field.sensitive || field.type === 'password')
}

const aliases: Record<string, string> = {
  company: 'employer organisation organization',
  ctc: 'salary annual pay compensation',
  fixed: 'salary annual pay',
  variable: 'salary bonus',
  mobile: 'phone contact',
  pan: 'tax id',
  uan: 'provident fund',
  passport: 'travel document',
}
export function matchesField(field: WalletField, query: string) {
  const label = field.label.toLowerCase()
  return (
    label.includes(query) ||
    [field.id, label].some((key) => aliases[key]?.includes?.(query)) ||
    (!isPrivate(field) &&
      (field.value.toLowerCase().includes(query) ||
        Boolean(field.listItem?.note?.toLowerCase().includes(query)))) ||
    Boolean(field.attachments?.some((file) => file.name.toLowerCase().includes(query)))
  )
}
export function searchCards(cards: Wallet[], query: string) {
  const term = query.trim().toLowerCase()
  return cards.flatMap((card) => {
    const matches =
      !term || [card.title, card.category].some((s) => s?.toLowerCase().includes(term))
    const sections = [card, ...(card.subcards ?? [])].flatMap((section) => {
      const include = matches || section.title.toLowerCase().includes(term)
      const fields = section.fields.filter((f) => include || matchesField(f, term))
      return include || fields.length ? [{ card: section, fields }] : []
    })
    return sections.length ? [{ card, sections }] : []
  })
}
export function daysUntil(date: string, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return (Date.parse(date + 'T00:00:00Z') - today) / 86400000
}

export function documentDates(cards: Wallet[]) {
  return activeCards(cards)
    .flatMap((card) =>
      [card, ...(card.subcards ?? [])].flatMap((section) =>
        section.fields.flatMap((field) =>
          field.expiresOn
            ? [{ card, section, field, date: field.expiresOn, days: daysUntil(field.expiresOn) }]
            : [],
        ),
      ),
    )
    .filter((item) => Number.isFinite(item.days))
    .sort((a, b) => a.days - b.days)
}
