import { expect, test } from 'vitest'
import { cleanName, profileNameError, limits } from './fieldLimits'
import { valueDirection } from './walletDisplay'
import { validateValue } from './validateValue'
import { translate, languages, textDirection } from '../i18n/language'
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
  for (const catalog of Object.values(translations)) {
    expect(Object.keys(catalog).sort()).toEqual(keys)
    for (const [source, translated] of Object.entries(catalog)) {
      expect(translated.trim(), source).not.toBe('')
      expect(translated.match(/\{\w+\}/g), source).toEqual(source.match(/\{\w+\}/g))
    }
  }
  for (const locale of Object.keys(languages) as Array<keyof typeof languages>) {
    expect(textDirection(locale)).toBe(['ar', 'ur'].includes(locale) ? 'rtl' : 'ltr')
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

test.each([
  ['Muéstrame todos los pasaportes', 'Buscar mis pasaportes'],
  ['Affiche tous les passeports', 'Trouve mes passeports'],
  ['اعرض جميع جوازات السفر', 'أظهر جواز سفري'],
  ['تمام پاسپورٹ دکھائیں', 'میرے پاسپورٹ دکھائیں'],
])('recognizes broader scope without changing a personal request for %s', (family, personal) => {
  expect(searchIntent(family).all).toBe(true)
  expect(matchesTerms('Passport number', searchIntent(family).terms)).toBe(true)
  expect(searchIntent(personal).all).toBe(false)
  expect(matchesTerms('Passport number', searchIntent(personal).terms)).toBe(true)
})

test.each(['Busca mi teléfono', 'Trouve mon téléphone', 'الهاتف؟', 'میرا فون دکھائیں۔'])(
  'matches phone labels from %s',
  (query) => {
    expect(matchesTerms('Phone', searchIntent(query).terms)).toBe(true)
  },
)

test('keeps phone numbers and web addresses readable within RTL content', () => {
  expect(valueDirection('tel')).toBe('ltr')
  expect(valueDirection('email')).toBe('ltr')
  expect(valueDirection('url')).toBe('ltr')
  expect(valueDirection('textarea')).toBe('auto')
})
