import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash, randomBytes, X509Certificate } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { env, execPath } from 'node:process'
import { after, before, test } from 'node:test'
import { signingKey, signBundle, verifyApkSigner } from './sign-android.mjs'

const temp = mkdtempSync(join(tmpdir(), 'vault-signing-test-'))
const store = join(temp, 'test only.p12')
const alias = 'disposable'
const input = join(temp, 'sample.aab')
const output = join(temp, 'signed.aab')
const password = randomBytes(24).toString('hex')

before(() => {
  // This test runs in its own Node process and never reads the developer's key.
  env.ANDROID_KEYSTORE_PATH = store
  env.ANDROID_KEY_ALIAS = alias
  env.ANDROID_STORE_PASSWORD = env.ANDROID_KEY_PASSWORD = password
  const key = ['-keystore', store, '-storepass:env', 'ANDROID_STORE_PASSWORD', '-alias', alias]
  execFileSync(
    'keytool',
    [
      '-genkeypair',
      ...key,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '365',
      '-dname',
      'CN=Disposable test',
      '-storetype',
      'PKCS12',
    ],
    { stdio: 'ignore' },
  )
  env.ANDROID_CERT_SHA256 = hash('sha256', execFileSync('keytool', ['-exportcert', ...key]))
  writeFileSync(join(temp, 'payload'), 'synthetic release')
  execFileSync('jar', ['cf', input, '-C', temp, 'payload'])
})
after(() => rmSync(temp, { recursive: true, force: true }))

test('missing credentials block signing', () => {
  const previous = env.ANDROID_KEY_PASSWORD
  try {
    delete env.ANDROID_KEY_PASSWORD
    assert.throws(signingKey, /Missing ANDROID_KEY_PASSWORD/)
  } finally {
    env.ANDROID_KEY_PASSWORD = previous
  }
})

test('a different certificate cannot sign an update', () => {
  const previous = env.ANDROID_CERT_SHA256
  try {
    env.ANDROID_CERT_SHA256 = '00'.repeat(32)
    assert.throws(signingKey, /Unexpected signing certificate/)
  } finally {
    env.ANDROID_CERT_SHA256 = previous
  }
})

test('a rejected password stays out of errors', () => {
  const wrong = randomBytes(24).toString('hex')
  try {
    env.ANDROID_STORE_PASSWORD = wrong
    assert.throws(
      signingKey,
      (error) => /keytool/.test(error.message) && !error.stack.includes(wrong),
    )
  } finally {
    env.ANDROID_STORE_PASSWORD = password
  }
})

test('APK verification requires exactly one matching certificate regardless of signer label', () => {
  const key = signingKey()
  const pem = new X509Certificate(key.certificate).toString()
  verifyApkSigner('Signer (minSdkVersion=28)\r\n' + pem, key)
  assert.throws(() => verifyApkSigner('', key), /Unexpected APK signer/)
  assert.throws(() => verifyApkSigner(pem + '\n' + pem, key), /Unexpected APK signer/)
  assert.throws(
    () => verifyApkSigner(pem, { certificate: randomBytes(32) }),
    /Unexpected APK signer/,
  )
})

test('a bundle signed with a disposable key passes strict JDK verification', () => {
  signBundle(input, output, signingKey())
  assert.ok(readFileSync(output).length > readFileSync(input).length)
})

test(
  'release APK and AAB pass signing and checksum verification',
  { skip: env.TEST_ANDROID_RELEASE !== '1' },
  () => {
    const { version, build, channel } = JSON.parse(readFileSync('dist/version.json'))
    execFileSync(execPath, ['scripts/sign-android.mjs'], {
      stdio: 'inherit',
      env: { ...env, POCKET_VAULT_CHANNEL: channel },
    })
    const dir = 'android/app/build/outputs/signed'
    const name = `PocketVault-${version}-${build}`
    const files = [name + '.apk', name + '.aab', 'mapping.txt']
    assert.deepEqual(readdirSync(dir).sort(), [...files, 'SHA256SUMS'].sort())
    const sums = files.map((file) => hash('sha256', readFileSync(join(dir, file))) + '  ' + file)
    assert.equal(readFileSync(join(dir, 'SHA256SUMS'), 'utf8'), sums.join('\n') + '\n')
  },
)
