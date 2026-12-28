import { expect, test, vi } from 'vitest'
import { product } from '../config/publication'
import { assertSigningChannel, checkRelease } from './readiness'

const approved = {
  ...product,
  publisher: 'Sample Publisher Ltd',
  supportEmail: 'help@sample-publisher.org',
  website: 'https://sample-publisher.org',
  privacyUrl: 'https://sample-publisher.org/privacy',
  termsUrl: 'https://sample-publisher.org/terms',
  revision: '2026-12-21',
  privacyApprovedRevision: '2026-12-21',
  termsApprovedRevision: '2026-12-21',
}

test('complete configuration passes without printing contact details', () => {
  const result = checkRelease('production', approved)
  expect(result.allowed).toBe(true)
  expect(result.report).toContain('Configuration ready')
  expect(result.report).not.toContain(approved.supportEmail)
})

test('the public pages use the reviewed configuration and flag stale terms separately', async () => {
  vi.doMock('../config/product.json', () => ({
    default: { ...approved, termsApprovedRevision: '' },
  }))
  vi.resetModules()
  try {
    const { publicPage } = await import('./publicSupport')
    expect(publicPage('privacy')).toContain(approved.publisher)
    expect(publicPage('privacy')).toContain(`rel="canonical" href="${approved.privacyUrl}"`)
    expect(publicPage('privacy')).not.toContain('Draft ·')
    expect(publicPage('terms')).toContain('Draft ·')
    expect(publicPage('contact')).toContain('mailto:' + approved.supportEmail)
    const { assertSigningChannel } = await import('./readiness')
    expect(() => assertSigningChannel('production', 'production')).toThrow(/blocked/)
  } finally {
    vi.doUnmock('../config/product.json')
    vi.resetModules()
  }
})

test.each([
  ['publisher', ' '],
  ['publisher', 'The Pocket Vault team'],
  ['supportEmail', 'support@pocketvault.example'],
  ['supportEmail', 'test@example.org'],
  ['supportEmail', 'broken@'],
  ['supportEmail', 'a@b.org?bcc=x@y.org'],
  ['website', 'http://sample-publisher.org'],
  ['website', 'https://localhost'],
  ['website', 'https://192.168.0.1'],
  ['privacyUrl', ''],
  ['privacyUrl', 'https://user@sample-publisher.org/privacy'],
  ['termsUrl', 'javascript:alert(1)'],
  ['termsUrl', approved.privacyUrl],
  ['revision', '2026-12-22'],
  ['privacyApprovedRevision', ''],
  ['termsApprovedRevision', '2026-01-01'],
])('%s = %j blocks production but allows internal testing', (field, value) => {
  const incomplete = { ...approved, [field]: value }
  const production = checkRelease('production', incomplete)
  expect(production.allowed).toBe(false)
  expect(production.report).toContain('BLOCK')
  const internal = checkRelease('internal', incomplete)
  expect(internal.allowed).toBe(true)
  expect(internal.report).toContain('WARN')
})

test('an impossible approval date cannot pass by matching the revision', () => {
  const revision = '2026-02-30'
  expect(
    checkRelease('production', {
      ...approved,
      revision,
      privacyApprovedRevision: revision,
      termsApprovedRevision: revision,
    }).allowed,
  ).toBe(false)
})

test('rejects unknown channels and prevents promotion by changing the signing environment', () => {
  expect(() => checkRelease('prod', approved)).toThrow(/channel/)
  expect(() => assertSigningChannel('internal', 'production')).toThrow(/must match/)
  expect(() => assertSigningChannel('production', 'internal')).toThrow(/must match/)
  expect(() => assertSigningChannel('internal', 'internal')).not.toThrow()
})
