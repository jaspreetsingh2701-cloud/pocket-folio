import type { ListCategory, Wallet, WalletField } from './mobileData'
import { makeId } from './walletRecords.ts'

export const unassigned = 'No category'
const defaults: ListCategory[] = [
  { name: 'Dairy', icon: 'Milk' },
  { name: 'Produce', icon: 'Leaf' },
  { name: 'Household', icon: 'House' },
  { name: 'Pantry', icon: 'Basket' },
]

// Store the category as the field label so search, sets and exports can read a list
// without maintaining a second copy of each item.
export function listCategories(cards: Wallet[]) {
  const options = new Map(defaults.map((entry) => [entry.name, entry]))
  for (const card of cards) {
    for (const entry of card.list?.categories ?? []) options.set(entry.name, entry)
  }
  return [...options.values()]
}

export function createList(owner: string, cards: Wallet[]): Wallet {
  let title = 'New list'
  let suffix = 2
  while (cards.some((card) => card.title === title)) title = 'List ' + suffix++
  return {
    id: makeId(),
    title,
    owner,
    category: 'Personal',
    tone: 'mint',
    icon: 'ListChecks',
    fields: [],
    list: { grouped: false, categories: [] },
    updatedAt: new Date().toISOString(),
  }
}

export function parseItems(text: string): WalletField[] {
  return text
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((value) => ({
      id: makeId(),
      label: unassigned,
      value,
      listItem: { checked: false },
    }))
}

export function groupItems(items: WalletField[], grouped: boolean, categories: ListCategory[]) {
  if (!grouped) return [{ name: '', items }]
  const groups = new Map<string, WalletField[]>(
    [...categories.map((c) => c.name), unassigned].map((name) => [name, []]),
  )
  for (const item of items) {
    const group = groups.get(item.label) ?? []
    group.push(item)
    groups.set(item.label, group)
  }
  return Array.from(groups, ([name, items]) => ({ name, items })).filter(
    (group) => group.items.length,
  )
}

// Keep other categories in their original slots when moving within a group.
export function reorderItems(
  fields: WalletField[],
  group: WalletField[],
  from: string,
  to: string,
) {
  const start = group.findIndex((item) => item.id === from)
  const end = group.findIndex((item) => item.id === to)
  if (start < 0 || end < 0 || start === end) return fields
  const reordered = [...group]
  reordered.splice(end, 0, ...reordered.splice(start, 1))
  const ids = new Set(group.map((item) => item.id))
  let index = 0
  return fields.map((field) => (ids.has(field.id) ? reordered[index++] : field))
}

export function updateListItems(
  card: Wallet,
  fields: WalletField[],
  category?: ListCategory,
): Wallet {
  if (!card.list) return card
  const categories = card.list.categories
  return {
    ...card,
    fields,
    list: {
      grouped: card.list.grouped && fields.some((item) => item.label !== unassigned),
      categories:
        category && !categories.some((entry) => entry.name === category.name)
          ? [...categories, category]
          : categories,
    },
  }
}
