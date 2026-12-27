import type { Wallet, WalletField } from './mobileData'
import { limitPins } from './walletDisplay.ts'

export const recoveryDays = 30
const day = 86400000

export function daysToRestore(card: Wallet, now: number) {
  if (!card.deletedAt) return null
  const deleted = Date.parse(card.deletedAt)
  if (!Number.isFinite(deleted)) return null
  return Math.max(0, Math.min(recoveryDays, Math.ceil((deleted + recoveryDays * day - now) / day)))
}

export function keepRecoverableCards(cards: Wallet[], now: number) {
  const expired = (card: Wallet) => daysToRestore(card, now) === 0
  return cards.some(expired) ? cards.filter((card) => !expired(card)) : cards
}

export function restoreWallet(card: Wallet): Wallet {
  return { ...card, archived: false, deletedAt: undefined, updatedAt: new Date().toISOString() }
}

export type RelatedCardMode = 'blank' | 'template' | 'employer'

export function relatedCard(
  parent: Wallet,
  title: string,
  mode: Exclude<RelatedCardMode, 'employer'>,
): Wallet {
  const copy = mode === 'template'
  return {
    id: makeId(),
    title,
    owner: parent.owner,
    tone: parent.tone,
    category: parent.category,
    icon: parent.icon,
    templateName: copy ? parent.templateName : undefined,
    fields: copy
      ? parent.fields.map(({ label, type, sensitive, options, section }) => ({
          id: makeId(),
          label,
          type,
          sensitive,
          section,
          options: options?.slice(),
          value: '',
        }))
      : [],
  }
}

export function makeId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  )
}

// Link legacy employment records to their editable subcards once, even if a user later changes the joining date.
export function normalizeWallets(wallets: Wallet[]): Wallet[] {
  const normalized: Wallet[] = wallets.map((wallet): Wallet => {
    if (wallet.id !== 'work' || (wallet.subcards?.length && !wallet.employmentHistory?.length))
      return {
        ...wallet,
        category:
          wallet.category ??
          (wallet.id === 'id'
            ? 'Identity'
            : wallet.id === 'pay' || wallet.id === 'pf'
              ? 'Finance'
              : wallet.id === 'work'
                ? 'Work'
                : 'Personal'),
      }
    const children: Wallet[] = [...(wallet.subcards ?? [])]
    const migrateCurrent = !children.length && wallet.fields.length > 0
    if (migrateCurrent)
      children.push({
        id: 'work-current-employment',
        title: 'Current employment',
        owner: wallet.owner,
        tone: wallet.tone,
        fields: wallet.fields,
      })
    const employmentHistory = wallet.employmentHistory?.map((record) => {
      const existing = children.find((child) =>
        record.subcardId
          ? child.id === record.subcardId
          : child.title === record.company &&
            child.fields.some(
              (field) => field.label === 'Joining date' && field.value === record.joiningDate,
            ),
      )
      if (existing) return { ...record, subcardId: existing.id }
      const fields: WalletField[] = [
        { id: makeId(), label: 'Company', value: record.company },
        { id: makeId(), label: 'Joining date', value: record.joiningDate },
        { id: makeId(), label: 'Exit date', value: record.exitDate ?? record.lastWorkingDay ?? '' },
        { id: makeId(), label: 'Work location', value: record.workLocation ?? '' },
        { id: makeId(), label: 'Address', value: record.address ?? '' },
        ...(record.hasUan && record.memberId
          ? [{ id: makeId(), label: 'Member ID', value: record.memberId, sensitive: true }]
          : []),
        { id: makeId(), label: 'Designation on exit', value: record.designationOnExit ?? '' },
        {
          id: makeId(),
          label: 'Last drawn salary',
          value: record.lastDrawnSalary ?? '',
          sensitive: true,
        },
      ].filter((field) => field.value)
      const subcardId = makeId()
      children.push({
        id: subcardId,
        title: record.company,
        owner: wallet.owner,
        tone: wallet.tone,
        fields,
      })
      return { ...record, subcardId }
    })
    return {
      ...wallet,
      employmentHistory,
      category: wallet.category ?? 'Work',
      fields: migrateCurrent ? [] : wallet.fields,
      subcards: children,
    }
  })
  return limitPins(normalized)
}
