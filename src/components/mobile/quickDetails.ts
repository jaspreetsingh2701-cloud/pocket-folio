import type { WalletField, WalletFieldType } from './mobileData'
import { validateDetail } from './timeline.ts'
import { validateValue } from './validateValue.ts'

export type DetailInput = Pick<
  WalletField,
  'label' | 'type' | 'value' | 'sensitive' | 'expiresOn' | 'options'
>

const formats = {
  Phone: 'tel',
  Email: 'email',
  Address: 'textarea',
  Name: 'input',
  Website: 'url',
  Note: 'textarea',
  Other: 'input',
} satisfies Record<string, WalletFieldType>

export type DetailKind = keyof typeof formats
export const detailKinds = (Object.keys(formats) as DetailKind[]).map((kind) => ({
  label: kind,
  value: kind,
}))

export interface EntryLine {
  value: string
  kind: DetailKind
  name: string
}

export function suggestKind(text: string): DetailKind {
  const value = text.trim()
  if (!value || /[\r\n]/.test(value)) return 'Note'
  if (/^https?:\/\//i.test(value) && !validateValue(value, 'url')) return 'Website'
  if (!validateValue(value, 'email')) return 'Email'
  // Avoid interpreting dates, short codes and long account numbers as phone numbers.
  const digits = value.replace(/\D/g, '').length
  if (
    !validateValue(value, 'tel') &&
    digits >= 7 &&
    digits <= 15 &&
    (/^\+/.test(value) ||
      /^\d{10}$/.test(value) ||
      (/[ ()-]/.test(value) && !/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}$/.test(value)))
  )
    return 'Phone'
  if (/^(dr|mr|ms|mrs|prof)\.?\s+\p{L}/iu.test(value)) return 'Name'
  if (
    /\b(street|road|avenue|lane|boulevard|sector|nagar|colony|apartment|flat|rd|ave)\b/i.test(value)
  )
    return 'Address'
  return 'Note'
}

// Retain corrections when lines move. Duplicate lines have independent choices.
export function reviewLines(text: string, previous: EntryLine[] = []): EntryLine[] {
  const existing = new Map<string, EntryLine[]>()
  for (const row of previous) {
    const matches = existing.get(row.value) ?? []
    matches.push(row)
    existing.set(row.value, matches)
  }
  return text
    .split(/\r\n?|\n/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => existing.get(value)?.shift() ?? { value, kind: suggestKind(value), name: '' })
}

export function prepareDetails(
  rows: EntryLine[],
  siblings: WalletField[],
  sensitive: boolean,
): DetailInput[] {
  const used = new Set(siblings.map((field) => field.label.trim().toLowerCase()))
  const nextNumber = new Map<string, number>()
  return rows.map(({ kind, name, value }) => {
    const custom = kind === 'Other' ? name.trim() : ''
    const base = custom || (kind === 'Other' ? 'Note' : kind)
    let label = base
    let suffix = nextNumber.get(base) ?? 2
    while (used.has(label.toLowerCase())) label = base + ' ' + suffix++
    nextNumber.set(base, suffix)
    used.add(label.toLowerCase())
    return {
      value: value.trim(),
      label,
      sensitive,
      type: kind === 'Other' && (!custom || value.includes('\n')) ? 'textarea' : formats[kind],
    }
  })
}

export function checkDetails(details: DetailInput[], siblings: WalletField[]) {
  const drafts = details.map((detail, index) => ({ ...detail, id: 'draft-' + index }))
  const all = [...siblings, ...drafts]
  for (const [index, draft] of drafts.entries()) {
    const error = validateValue(draft.value, draft.type) || validateDetail(all, draft)
    if (error) return { index, error }
  }
}
