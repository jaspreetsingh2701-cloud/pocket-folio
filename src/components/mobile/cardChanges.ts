import type { Wallet, WalletField } from './mobileData'
import { restoreWallet } from './walletRecords.ts'

export function updateCard(
  cards: Wallet[],
  id: string,
  change: (card: Wallet) => Wallet,
): Wallet[] {
  return cards.map((card) => {
    if (card.id === id) return change(card)
    const child = card.subcards?.find((item) => item.id === id)
    if (!child) return card
    const updated = change(child)
    return {
      ...card,
      updatedAt: updated.updatedAt !== child.updatedAt ? updated.updatedAt : card.updatedAt,
      subcards: card.subcards?.map((item) => (item.id === id ? updated : item)),
    }
  })
}

export function restoreField(card: Wallet, field: WalletField, index: number) {
  if (card.fields.some((f) => f.id === field.id)) return card
  const fields = card.fields.slice()
  fields.splice(index, 0, field)
  return { ...card, fields }
}

export function moveDetail(
  cards: Wallet[],
  sourceId: string,
  targetId: string,
  field: WalletField,
  updatedAt: string,
) {
  const all = cards.flatMap((card) => [card, ...(card.subcards ?? [])])
  const target = all.find((card) => card.id === targetId)
  const source = all.find((card) => card.id === sourceId)
  if (
    !source ||
    !target ||
    source === target ||
    target.list ||
    source.list ||
    !source.fields.some((f) => f.id === field.id) ||
    target.fields.some((f) => f.id === field.id)
  )
    return cards
  const removed = updateCard(cards, sourceId, (card) => ({
    ...card,
    updatedAt,
    fields: card.fields.filter((f) => f.id !== field.id),
  }))
  return updateCard(removed, targetId, (card) => ({
    ...card,
    updatedAt,
    fields: [...card.fields, { ...field, section: undefined }],
  }))
}

// Keep removed children out of active searches, exports and schedules. Retain the
// parent link and any legacy history so a restore can put the entry back in place.
export function recycleRelated(cards: Wallet[], parentId: string, id: string, deletedAt: string) {
  const parent = cards.find((card) => card.id === parentId)
  const index = parent?.subcards?.findIndex((card) => card.id === id) ?? -1
  const child = parent?.subcards?.[index]
  if (!parent || !child) return cards
  const record = parent.employmentHistory?.find((entry) => entry.subcardId === id)
  return [
    ...cards.map((card) =>
      card !== parent
        ? card
        : {
            ...card,
            updatedAt: deletedAt,
            subcards: card.subcards?.filter((item) => item.id !== id),
            employmentHistory: card.employmentHistory?.filter((entry) => entry.subcardId !== id),
          },
    ),
    { ...child, deletedAt, removedFrom: { parentId, index, record } },
  ]
}

export function recoverCard(cards: Wallet[], target: Wallet) {
  const { removedFrom, ...restored } = restoreWallet(target)
  const parent = cards.find((item) => item.id === removedFrom?.parentId)
  if (!parent || !removedFrom) return cards.map((item) => (item.id === target.id ? restored : item))
  const activeParent = parent.deletedAt ? restoreWallet(parent) : parent
  const subcards = [...(parent.subcards ?? [])]
  subcards.splice(removedFrom.index, 0, restored)
  const employmentHistory = removedFrom.record
    ? [...(parent.employmentHistory ?? []), removedFrom.record]
    : parent.employmentHistory
  return cards
    .filter((item) => item.id !== target.id)
    .map((item) => (item === parent ? { ...activeParent, subcards, employmentHistory } : item))
}

// Restore only order and pins. Edits made since the action must survive undo.
export function restoreOrder<T extends { id: string; pinned?: boolean }>(
  current: T[],
  previous: T[],
) {
  const byId = new Map(current.map((item) => [item.id, item]))
  const ordered = previous.flatMap((item) => {
    const latest = byId.get(item.id)
    byId.delete(item.id)
    return latest ? [{ ...latest, pinned: item.pinned }] : []
  })
  return [...ordered, ...byId.values()]
}
