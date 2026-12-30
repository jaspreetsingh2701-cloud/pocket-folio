import type { Wallet } from '../mobile/mobileData'
import { cardSummary, hasDetail, visibleFields } from '../mobile/walletDisplay'
import { useLanguage } from './language'

export function CardSummary({ card }: { card: Wallet }) {
  const { hi } = useLanguage()
  if (!hi) return cardSummary(card)
  if (card.list) {
    const count = card.fields.filter((field) => field.listItem?.checked).length
    return card.fields.length ? card.fields.length + ' में से ' + count + ' पूरे' : 'पहली चीज़ जोड़ें'
  }
  const count = visibleFields(card.fields).filter(hasDetail).length
  const related = card.subcards?.length ?? 0
  return [
    count ? count + (count === 1 ? ' जानकारी' : ' जानकारियाँ') : related ? '' : 'भरने के लिए तैयार',
    related ? related + ' संबंधित कार्ड' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
