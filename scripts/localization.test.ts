import { readdirSync, readFileSync } from 'node:fs'
import ts from 'typescript'
import { expect, test } from 'vitest'
import { translations } from '../src/components/i18n/translations'
import { matchesTerms, searchIntent } from '../src/components/search/intent'

// Only literal t() calls are statically knowable. Do not feed saved data into a translator.
test('every literal translation key in active React screens exists in each new catalog', () => {
  const missing = new Set<string>()
  for (const path of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    if (!path.endsWith('.tsx') || path.endsWith('.test.tsx') || path.endsWith('DocumentScan.tsx'))
      continue
    const file = ts.createSourceFile(
      path,
      readFileSync('src/' + path, 'utf8'),
      ts.ScriptTarget.Latest,
    )
    function visit(node: ts.Node) {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 't'
      ) {
        const [key] = node.arguments
        if (key && ts.isStringLiteralLike(key)) {
          for (const [language, catalog] of Object.entries(translations)) {
            if (!Object.hasOwn(catalog, key.text)) missing.add(language + ' · ' + key.text)
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(file)
  }
  expect([...missing]).toEqual([])
})

test.each(Object.entries(translations))(
  'localized search suggestions work in %s',
  (_language, catalog) => {
    const family = searchIntent(catalog['Find family passports'])
    expect(family.all).toBe(true)
    expect(matchesTerms('Passport', family.terms)).toBe(true)
    expect(matchesTerms('Dubai travel', searchIntent(catalog['Find Dubai travel']).terms)).toBe(
      true,
    )
  },
)
