import type { FormTemplate, Wallet, WalletField } from './mobileData'
import { activeCards, visibleFields } from './walletDisplay.ts'
import { makeId } from './walletRecords.ts'

export const setLimit = 4
const suggestions = [
  ['Personal details', 'Full name', 'Date of birth', 'Nationality'],
  ['Contact', 'Full name', 'Mobile', 'Email', 'Alternate phone', 'Phone'],
  ['Address', 'Full name', 'Current address', 'Permanent address', 'PIN code', 'Address'],
  ['Identity', 'Full name', 'Passport number', 'Driving licence number', 'PAN', 'Aadhaar'],
  ['Bank details', 'Bank', 'Account holder', 'Account number', 'IFSC', 'Branch'],
  ['Employment', 'Company', 'Job title', 'Joining date', 'Work location'],
  ['Vehicle details', 'Make', 'Model', 'Registration number', 'Insurer', 'Policy number'],
  ['Utilities', 'Electricity provider', 'Consumer number', 'Broadband provider', 'Customer ID'],
  ['Hotel check-in', 'Full name', 'Mobile', 'Passport number', 'Current address'],
  ['Emergency', 'Full name', 'Blood group', 'Allergies', 'Doctor', 'Helpline'],
  [
    'Job application',
    'Full name',
    'Mobile',
    'Email',
    'Company',
    'Notice period',
    'Total CTC',
    'Résumé',
  ],
  ['Background check', 'Full name', 'PAN', 'Aadhaar', 'Current address', 'Address'],
  ['KYC', 'Full name', 'PAN', 'Aadhaar', 'Mobile', 'Current address', 'Address'],
  ['PF transfer', 'Full name', 'UAN', 'Member ID'],
  ['Pet care', 'Pet name', 'Vet name', 'Vaccine', 'Clinic'],
  ['Education', 'School', 'College', 'Degree', 'Year of graduation', 'Qualification'],
  ['Insurance', 'Insurer', 'Policy number', 'Policyholder', 'Helpline'],
]

export function suggestedSets(cards: Wallet[], saved: FormTemplate[]) {
  const fields = activeCards(cards)
    .filter((card) => !card.list)
    .flatMap((card) => [card, ...(card.subcards ?? [])])
    .flatMap((card) => visibleFields(card.fields))
  const byLabel = new Map<string, WalletField>()
  for (const field of fields) {
    const key = field.label.toLowerCase()
    if (!byLabel.has(key)) byLabel.set(key, field)
  }
  return suggestions.flatMap(([name, ...labels]) => {
    if (
      saved.some((set) => set.suggestion === name || set.name.toLowerCase() === name.toLowerCase())
    )
      return []
    const fieldIds = labels.flatMap((label) => byLabel.get(label.toLowerCase())?.id ?? [])
    const minimum = name === 'Hotel check-in' ? 3 : 2
    if (
      fieldIds.length < minimum ||
      (name === 'Job application' && !byLabel.has('company')) ||
      (name === 'Hotel check-in' && !byLabel.has('passport number')) ||
      (['Background check', 'KYC'].includes(name) &&
        !byLabel.has('pan') &&
        !byLabel.has('aadhaar')) ||
      (name === 'Emergency' && !byLabel.has('blood group') && !byLabel.has('doctor')) ||
      (name === 'Vehicle details' && !byLabel.has('registration number') && !byLabel.has('make')) ||
      (name === 'PF transfer' && !byLabel.has('uan'))
    )
      return []
    return [{ name, fieldIds, customFields: [], suggestion: name }]
  })
}

export function initialSets(cards: Wallet[]): FormTemplate[] {
  return suggestedSets(cards, [])
    .slice(0, setLimit)
    .map((set) => ({ ...set, id: makeId(), pinned: true }))
}

export function homeSets(sets: FormTemplate[]) {
  return sets.filter((set) => set.pinned).slice(0, setLimit)
}

export function toggleSetPin(sets: FormTemplate[], target: FormTemplate) {
  if (!target.pinned && homeSets(sets).length >= setLimit) return sets
  return sets.map((set) => (set.id === target.id ? { ...set, pinned: !set.pinned } : set))
}

export function moveSet(sets: FormTemplate[], target: FormTemplate, step: 1 | -1) {
  const next = [...sets]
  const index = sets.findIndex((set) => set.id === target.id)
  const group = sets.filter((set) => !!set.pinned === !!target.pinned)
  const neighbour = group[group.indexOf(target) + step]
  if (index < 0 || !neighbour) return sets
  const other = sets.indexOf(neighbour)
  next[index] = neighbour
  next[other] = target
  return next
}
