import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { env } from 'node:process'

const read = (path) => readFileSync(path, 'utf8')
const release = JSON.parse(read('dist/version.json'))
const offline = JSON.parse(
  read('dist/offline-assets.js').replace(/^self\.offlineBuild = |;\s*$/g, ''),
)
const build = env.POCKET_VAULT_BUILD ?? execFileSync('git', ['rev-list', '--count', 'HEAD'])

assert.equal(release.version, JSON.parse(read('package.json')).version)
assert.equal(release.build, Number(build))
assert.equal(release.channel, env.POCKET_VAULT_CHANNEL ?? 'internal')
assert.equal(release.id, offline.id)
assert.ok(offline.files.includes('launch.js'), 'The offline shell needs the first-paint script')
const headers = read('dist/_headers')
assert.ok(headers.startsWith('/*\n'), 'Apply the browser policy to every response')
assert.match(headers, /Content-Security-Policy: .*frame-ancestors 'none'/)
assert.match(headers, /Referrer-Policy: no-referrer/)
assert.ok(!offline.files.includes('version.json'), 'Update checks must bypass the offline cache')
