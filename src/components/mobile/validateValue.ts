import type { WalletFieldType } from './mobileData'
export function validateValue(
  value: string,
  type: WalletFieldType = 'input',
  options: string[] = [],
) {
  if (type === 'radio' && options.length === 0) {
    return 'Add at least one option.'
  }
  if (type === 'radio' && value && !options.includes(value)) {
    return 'Choose a value from the current options.'
  }
  if (type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Enter a valid email address.'
  }
  if (type === 'url' && value) {
    try {
      new URL(value)
    } catch {
      return 'Enter a valid URL including https://.'
    }
  }
  if (type === 'tel' && value && !/^[+()\d\s.-]{7,20}$/.test(value)) {
    return 'Enter a valid phone number.'
  }

  return ''
}
