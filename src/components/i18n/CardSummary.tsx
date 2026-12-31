import type { Wallet } from '../mobile/mobileData'
import { cardSummary, hasDetail, visibleFields } from '../mobile/walletDisplay'
import { useLanguage } from './language'

export function CardSummary({ card }: { card: Wallet }) {
  const { hi, t, preferences } = useLanguage()
  if (preferences.app === 'en') return cardSummary(card)
  if (!hi) {
    if (card.list)
      return card.fields.length
        ? card.fields.filter((field) => field.listItem?.checked).length + ' / ' + card.fields.length
        : t('Add an item')
    const count = visibleFields(card.fields).filter(hasDetail).length
    const linked = card.subcards?.length ?? 0
    return [
      count ? t('Details') + ' · ' + count : linked ? '' : t('Ready to fill'),
      linked ? t('Linked cards') + ' · ' + linked : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  if (card.list) {
    const count = card.fields.filter((field) => field.listItem?.checked).length
    return card.fields.length ? card.fields.length + ' में से ' + count + ' पूरे' : 'पहली चीज़ जोड़ें'
  }
  const count = visibleFields(card.fields).filter(hasDetail).length
  const related = card.subcards?.length ?? 0
  return [
    count ? count + (count === 1 ? ' जानकारी' : ' जानकारियाँ') : related ? '' : 'भरने के लिए तैयार',
    related ? related + ' लिंक किए कार्ड' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
