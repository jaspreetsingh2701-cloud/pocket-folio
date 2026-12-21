import type { Wallet, WalletField } from './mobileData'
import { searchCards, visibleFields } from './walletDisplay.ts'

export type ExportSection = Pick<Wallet, 'id' | 'title' | 'fields'>

// Scope field IDs to the card. Two employment records can have the same field names.
export function exportKey(section: ExportSection, field: WalletField) {
  return JSON.stringify([section.id, field.id])
}

export function exportSections(cards: Wallet[], query = ''): ExportSection[] {
  return searchCards(
    cards.filter((card) => !card.deletedAt),
    query,
  ).flatMap(({ card: parent, sections }) =>
    sections.flatMap(({ card, fields }) => {
      if (card.deletedAt) return []
      const available = visibleFields(card.fields).filter(
        (field) => fields.includes(field) && (field.value.trim() || field.attachments?.length),
      )
      if (!available.length) return []
      return [
        {
          id: card.id,
          title: parent === card ? card.title : parent.title + ' · ' + card.title,
          fields: available.map((field) =>
            field.listItem
              ? {
                  ...field,
                  label:
                    (field.listItem.checked ? 'Checked' : 'To do') +
                    (field.label === 'No category' ? '' : ' · ' + field.label),
                  value: [field.value, field.listItem.note].filter(Boolean).join(' — '),
                }
              : field,
          ),
        },
      ]
    }),
  )
}

// The print view receives only the requested data, with no links back to subcards or history.
export function selectedSections(
  sections: ExportSection[],
  selection: ReadonlySet<string>,
  includeFiles: boolean,
): ExportSection[] {
  return sections.flatMap((section) => {
    const fields = section.fields
      .filter(
        (field) =>
          selection.has(exportKey(section, field)) &&
          (field.value.trim() || (includeFiles && field.attachments?.length)),
      )
      .map(({ id, label, value, type, sensitive, attachments }) => ({
        id,
        label,
        value,
        type,
        sensitive,
        attachments: includeFiles ? attachments : undefined,
      }))
    return fields.length ? [{ id: section.id, title: section.title, fields }] : []
  })
}
