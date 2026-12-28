import { expect, test, vi } from 'vitest'
import { releaseInfo } from './release'
import { version } from '../package.json'

test('release builds use the package version and a numeric Android build code', () => {
  vi.stubEnv('POCKET_VAULT_BUILD', '2100000000')
  try {
    const release = releaseInfo()
    expect(release).toMatchObject({ version, build: 2_100_000_000 })
    expect(release.id).toBe(Date.parse(release.builtAt).toString(36))
  } finally {
    vi.unstubAllEnvs()
  }
})

test.each(['', '0', '01', '-1', '1e3', '3.14', '2100000001'])(
  'rejects invalid build %j',
  (number) => {
    expect(() => releaseInfo(version, number)).toThrow(/POCKET_VAULT_BUILD/)
  },
)

test.each(['1.0', 'v1.0.0', '01.0.0', '1.0.0-beta'])('rejects invalid release %j', (name) => {
  expect(() => releaseInfo(name, '12')).toThrow(/major.minor.patch/)
})
