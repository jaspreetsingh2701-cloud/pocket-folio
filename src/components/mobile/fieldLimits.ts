import type { WalletFieldType } from './mobileData'

// Apply only to new input, never imported data or credentials used to unlock the vault.
export const limits = {
  profile: 30,
  card: 40,
  category: 30,
  label: 60,
  listItem: 250,
  listNote: 250,
  search: 200,
  setName: 48,
  appointment: 100,
  address: 500,
  paste: 50000,
  value: {
    input: 1000,
    textarea: 5000,
    tel: 25,
    url: 2048,
    email: 254,
    number: 100,
    password: 5000,
    date: 10,
    checkbox: 5,
    radio: 250,
  } satisfies Record<WalletFieldType, number>,
} as const
const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null
export function nameLength(name: string) {
  return segmenter ? Array.from(segmenter.segment(name)).length : Array.from(name).length
}
export function cleanName(value: string) {
  return value.trim().replace(/\s+/g, ' ').normalize()
}
export function profileNameError(value: string, taken: string[]) {
  const name = cleanName(value)
  if (!name) return 'Enter a name'
  if (nameLength(name) > limits.profile) return 'Shorten the profile name.'
  if (taken.some((other) => cleanName(other).toLowerCase() === name.toLowerCase()))
    return 'Choose a different profile name.'
  return ''
}
