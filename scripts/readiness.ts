import { appendFileSync } from 'node:fs'
import process, { argv, env, stdout } from 'node:process'
import { approved, product, publicUrl, validMailbox } from '../config/publication.ts'
import app from '../package.json' with { type: 'json' }
import capacitor from '../capacitor.config.ts'

export function releaseChannel(value: string) {
  if (value === 'internal' || value === 'production') return value
  throw new Error('Choose internal or production for the release channel.')
}

export function readiness(config = product) {
  const privacy = publicUrl(config.privacyUrl)
  const terms = publicUrl(config.termsUrl)
  const publisher = config.publisher?.trim()
  return [
    ['Application version', /^\d+\.\d+\.\d+$/.test(app.version)],
    ['Application name', config.appName === 'Pocket Vault'],
    ['Android application ID', capacitor.appId === 'com.pocketfolio.app'],
    ['Native bridge logging disabled', capacitor.android?.loggingBehavior === 'none'],
    [
      'Publisher identity',
      !!publisher && !/^(the pocket vault team|tbd|todo|placeholder)$/i.test(publisher),
    ],
    ['Support email', validMailbox(config.supportEmail)],
    ['Public website (HTTPS)', !!publicUrl(config.website)],
    ['Public privacy URL (HTTPS)', !!privacy],
    ['Separate terms URL (HTTPS)', !!terms && terms !== privacy],
    [
      'Privacy approval for current revision',
      approved(config.revision, config.privacyApprovedRevision),
    ],
    [
      'Terms approval for current revision',
      approved(config.revision, config.termsApprovedRevision),
    ],
  ] as const
}

export function checkRelease(channel: string, config = product) {
  const checks = readiness(config)
  const blocked = checks.some(([, ok]) => !ok)
  const strict = releaseChannel(channel) === 'production'
  const lines = checks.map(
    ([label, ok]) => `- ${ok ? 'PASS' : strict ? 'BLOCK' : 'WARN'} — ${label}`,
  )
  const warning = strict ? 'Production release blocked' : 'Internal testing only'
  const result = blocked ? warning : 'Configuration ready'
  return {
    ready: !blocked,
    allowed: !blocked || !strict,
    report: [`## Pocket Vault release readiness (${channel})`, '', ...lines, '', result, ''].join(
      '\n',
    ),
  }
}

export function assertSigningChannel(
  actual: string,
  expected = env.POCKET_VAULT_CHANNEL ?? 'production',
) {
  if (actual !== releaseChannel(expected)) throw new Error('Build and signing channels must match.')
  const { allowed, report } = checkRelease(actual)
  if (!allowed) throw new Error(report)
}

if (import.meta.main) {
  const { allowed, report } = checkRelease(argv[2] ?? 'production')
  stdout.write(report)
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, report)
  if (!allowed) process.exitCode = 1
}
