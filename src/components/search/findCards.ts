import { templateLabel } from '../i18n/templateLabel'
import { activeCards, isPrivate, matchesField } from '../mobile/walletDisplay'
import type { Wallet, WalletField } from '../mobile/mobileData'
import { searchIntent, matchesTerms } from './intent'

// Search by labels and file names, never by the content of private answers.
// Keep this separate from filters used to select data for export.
function matchesDetail(card: Wallet, field: WalletField, term: string) {
  return (
    matchesField(field, term) ||
    matchesTerms(
      [
        field.label,
        ...(['hi', 'fr', 'es', 'ur', 'ar'] as const).map((language) =>
          templateLabel(card, field.label, language),
        ),
        ...(field.attachments ?? []).map((file) => file.name),
        ...(!isPrivate(field) ? [field.value, field.listItem?.note] : []),
      ].join(' '),
      [term],
    )
  )
}

export function findCards(cards: Wallet[], query: string) {
  const { terms } = searchIntent(query)
  return activeCards(cards).flatMap((card) => {
    const sections = [card, ...activeCards(card.subcards ?? [])].flatMap((section) => {
      const title = [card.title, card.category, section.title, section.category].join(' ')
      const remaining = terms.filter((term) => !matchesTerms(title, [term]))
      const fields = section.fields.filter((field) =>
        remaining.every((term) => matchesDetail(section, field, term)),
      )
      if (remaining.length && !fields.length) return []
      const hits = query.trim()
        ? fields.filter(
            (field) =>
              remaining.length || terms.every((term) => matchesDetail(section, field, term)),
          )
        : []
      return [{ card: section, hits, titleMatch: !remaining.length }]
    })
    return sections.length ? [{ card, sections }] : []
  })
}
