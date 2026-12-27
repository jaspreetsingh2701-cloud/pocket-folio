import type { Wallet } from './mobileData'

const exportKey = (id: string) => 'pocket-folio-export:' + id

export function readLastBackup(id: string) {
  try {
    return localStorage.getItem(exportKey(id))
  } catch {
    return null
  }
}

export function readBackupSize(id: string) {
  try {
    return Number(localStorage.getItem(exportKey(id) + ':size')) || null
  } catch {
    return null
  }
}

export function recordBackup(id: string, date: string, bytes: number) {
  try {
    localStorage.setItem(exportKey(id), date)
    localStorage.setItem(exportKey(id) + ':size', String(bytes))
  } catch {
    // The export still works when the browser blocks local preferences.
  }
}

export function updatedCardsSince(cards: Wallet[], date: string) {
  const since = Date.parse(date)
  function changed(card: Wallet): boolean {
    return Boolean(
      (card.updatedAt && Date.parse(card.updatedAt) > since) ||
      (card.deletedAt && Date.parse(card.deletedAt) > since) ||
      card.fields.some((field) => field.updatedAt && Date.parse(field.updatedAt) > since) ||
      card.subcards?.some(changed),
    )
  }
  return cards.filter(changed).length
}
