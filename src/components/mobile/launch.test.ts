import { expect, test } from 'vitest'
import { cleanName, profileNameError, limits } from './fieldLimits'
import { validateValue } from './validateValue'
import { translate, languages } from '../i18n/language'
import { translations } from '../i18n/translations'
import { matchesTerms, searchIntent } from '../search/intent'
test('profile names count user-perceived characters and reject duplicates after normalization', () => {
  expect(cleanName('  A    B ')).toBe('A B')
  expect(profileNameError('👨‍👩‍👧'.repeat(30), [])).toBe('')
  expect(profileNameError('👨‍👩‍👧'.repeat(31), [])).not.toBe('')
  expect(profileNameError(' E\u0301va ', ['Éva'])).not.toBe('')
})
test('validation catches pasted input even without a DOM limit', () => {
  for (const type of Object.keys(limits.value) as Array<keyof typeof limits.value>) {
    expect(validateValue('z'.repeat(limits.value[type] + 1), type)).toBe('This value is too long.')
  }
})
test('language resources use matching keys and keep dynamic card names', () => {
  const keys = Object.keys(translations.es).sort()
  for (const locale of Object.values(translations)) expect(Object.keys(locale).sort()).toEqual(keys)
  for (const locale of Object.keys(languages) as Array<keyof typeof languages>) {
    expect(translate(locale, 'View all {card} details')).toContain('{card}')
    expect(translate(locale, 'My custom field')).toBe('My custom field')
  }
})
test.each([
  'Buscar mi pasaporte',
  'Trouver mon passeport',
  'أظهر جواز سفري',
  'میرا پاسپورٹ دکھائیں',
])('understands %s locally', (query) => {
  expect(matchesTerms('Passport number', searchIntent(query).terms)).toBe(true)
})
