import { execFileSync } from 'node:child_process'
import { env } from 'node:process'
import { version } from '../package.json'

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function historyLength() {
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    throw new Error('Fetch full Git history or set POCKET_VAULT_BUILD before building.')
  }
  return git('rev-list', '--count', 'HEAD')
}

export function releaseInfo(name = version, buildCode = env.POCKET_VAULT_BUILD ?? historyLength()) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(name)) {
    throw new Error('Use major.minor.patch for the version in package.json.')
  }
  if (!/^[1-9]\d*$/.test(buildCode) || Number(buildCode) > 2_100_000_000) {
    throw new Error('POCKET_VAULT_BUILD must be an integer between 1 and 2100000000.')
  }

  // Rebuilding the same commit must still invalidate the offline shell.
  const now = new Date()
  return {
    version: name,
    build: Number(buildCode),
    builtAt: now.toISOString(),
    id: now.getTime().toString(36),
  }
}
