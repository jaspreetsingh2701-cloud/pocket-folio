import type { WalletField } from './mobileData'

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

// A birth or issue date is not an expiry. Leave ambiguous numeric dates for manual review.
export function scanExpiry(text: string) {
  const match = text.match(
    /\b(?:valid\s+(?:until|till|to)|date of expiry|expiry(?: date)?|expires(?: on)?|expiration date)\s*[:.-]?\s*(\d{1,4})[\s./-]+([a-z]{3,9}|\d{1,2})[\s./-]+(\d{1,4})\b/i,
  )
  if (!match) return ''
  const [, first, middle, last] = match
  const iso = first.length === 4
  if (!iso && last.length !== 4) return ''
  const year = Number(iso ? first : last)
  const day = Number(iso ? last : first)
  const namedMonth = /^[a-z]/i.test(middle)
  const month = namedMonth ? months.indexOf(middle.toLowerCase().slice(0, 3)) + 1 : Number(middle)
  if (!iso && !namedMonth && day <= 12 && day !== month) return ''
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  )
    return ''
  return date.toISOString().slice(0, 10)
}

export function documentLabel(text: string) {
  if (/\b(?:driving|driver['’]?s?) licen[cs]e\b/i.test(text)) return 'Driving licence'
  if (/\bpassport\b/i.test(text)) return 'Passport'
  if (/\b(?:insurance policy|policy number)\b/i.test(text)) return 'Insurance policy'
  return ''
}

function documentNumber(text: string) {
  const match = text.match(
    /\b(?:licen[cs]e|passport|policy|document|DL)\s*(?:no\.?|number|#)\s*:?\s*([a-z0-9 -]{4,35})/i,
  )
  return match?.[1].replace(/[- ]/g, '').toUpperCase()
}

export function findDocumentMatch(fields: WalletField[], label: string, text: string) {
  const number = documentNumber(text)
  const normalized = text.trim().toLowerCase()
  return (
    fields.find(
      (field) =>
        field.value.trim().toLowerCase() === normalized ||
        (number &&
          (documentNumber(field.value) === number ||
            field.value.replace(/[- ]/g, '').toUpperCase() === number)),
    ) ?? fields.find((field) => field.label.trim().toLowerCase() === label.trim().toLowerCase())
  )
}
