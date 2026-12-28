import { execFileSync } from 'node:child_process'
import { hash, X509Certificate } from 'node:crypto'
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { env, platform } from 'node:process'
import { assertSigningChannel } from './readiness.ts'

// Keep tool output, aliases and key paths out of errors. Passwords travel via the
// child environment only, never as command-line arguments.
function run(tool, args, cwd) {
  try {
    return execFileSync(tool, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
  } catch {
    throw new Error(
      `Android release failed at ${tool.split(sep).at(-1)}. Check the SDK, inputs and signing credentials.`,
    )
  }
}

function required(name) {
  const value = env[name]
  if (!value?.trim()) throw new Error(`Missing ${name}`)
  return value
}

export function signingKey() {
  const path = required('ANDROID_KEYSTORE_PATH')
  const alias = required('ANDROID_KEY_ALIAS')
  required('ANDROID_STORE_PASSWORD')
  required('ANDROID_KEY_PASSWORD')
  const expected = required('ANDROID_CERT_SHA256').replaceAll(':', '').toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(expected)) throw new Error('Invalid ANDROID_CERT_SHA256')
  if (!isAbsolute(path) || alias.startsWith('-')) throw new Error('Invalid keystore path or alias')
  let store
  try {
    store = realpathSync(path)
  } catch {
    throw new Error('Cannot read ANDROID_KEYSTORE_PATH')
  }
  const location = relative(realpathSync('.'), store)
  if (!isAbsolute(location) && !location.startsWith('..' + sep)) {
    throw new Error('Keep the signing key outside the checkout')
  }
  const options = ['-keystore', store, '-storepass:env', 'ANDROID_STORE_PASSWORD']
  const certificate = run('keytool', ['-exportcert', ...options, '-alias', alias])
  if (hash('sha256', certificate) !== expected) throw new Error('Unexpected signing certificate')
  if (new X509Certificate(certificate).subject.includes('CN=Android Debug')) {
    throw new Error('The Android debug key cannot sign a release')
  }
  return { store, alias, options, certificate }
}

export function signBundle(input, output, key) {
  run('jarsigner', [
    ...key.options,
    '-keypass:env',
    'ANDROID_KEY_PASSWORD',
    '-signedjar',
    output,
    input,
    key.alias,
  ])
  run('jarsigner', ['-verify', '-strict', ...key.options, output, key.alias])
}

export function verifyApkSigner(report, key) {
  // Build Tools can label signers by number or SDK range. Compare the DER bytes.
  const certificates = report.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g)
  if (
    certificates?.length !== 1 ||
    !new X509Certificate(certificates[0]).raw.equals(key.certificate)
  ) {
    throw new Error('Unexpected APK signer')
  }
}

function signApk(input, output, key, version, build) {
  const tools = join(required('ANDROID_HOME'), 'build-tools', '37.0.0')
  const signer = ['-jar', join(tools, 'lib', 'apksigner.jar')]
  const zipalign = join(tools, platform === 'win32' ? 'zipalign.exe' : 'zipalign')
  const aapt = join(tools, platform === 'win32' ? 'aapt2.exe' : 'aapt2')
  const info = run(aapt, ['dump', 'badging', input]).toString()
  if (
    !info.includes("package: name='com.pocketfolio.app'") ||
    !info.includes("versionCode='" + build + "'") ||
    !info.includes("versionName='" + version + "'") ||
    info.includes('application-debuggable')
  ) {
    throw new Error('Expected a non-debuggable Pocket Vault APK with matching release metadata')
  }
  run(zipalign, ['-c', '-P', '16', '4', input])
  run('java', [
    ...signer,
    'sign',
    '--ks',
    key.store,
    '--ks-key-alias',
    key.alias,
    '--ks-pass',
    'env:ANDROID_STORE_PASSWORD',
    '--key-pass',
    'env:ANDROID_KEY_PASSWORD',
    '--v4-signing-enabled',
    'false',
    '--out',
    output,
    input,
  ])
  const report = run('java', [...signer, 'verify', '--print-certs-pem', output])
  verifyApkSigner(report.toString(), key)
}

function signRelease() {
  const outputs = resolve('android/app/build/outputs')
  const input = join(outputs, 'unsigned')
  const metadata = readFileSync(join(input, 'version.json'))
  const { version, build, channel } = JSON.parse(metadata)
  assertSigningChannel(channel)
  const key = signingKey()
  if (!/^\d+\.\d+\.\d+$/.test(version) || !Number.isSafeInteger(build) || build < 1) {
    throw new Error('Invalid release version or build')
  }
  const name = `PocketVault-${version}-${build}`
  const temp = mkdtempSync(join(outputs, 'signing-'))
  try {
    // Verify both archives contain the same web build before using the key.
    for (const [file, path] of [
      ['app.apk', 'assets/public/version.json'],
      ['app.aab', 'base/assets/public/version.json'],
    ]) {
      run('jar', ['xf', join(input, file), path], temp)
      if (!readFileSync(join(temp, path)).equals(metadata)) throw new Error('Mismatched ' + file)
    }
    const apk = name + '.apk'
    const bundle = name + '.aab'
    const signed = mkdtempSync(join(temp, 'verified-'))
    signApk(join(input, 'app.apk'), join(signed, apk), key, version, build)
    signBundle(join(input, 'app.aab'), join(signed, bundle), key)
    copyFileSync(join(input, 'mapping.txt'), join(signed, 'mapping.txt'))
    const files = [apk, bundle, 'mapping.txt']
    const checksums = files.map(
      (file) => hash('sha256', readFileSync(join(signed, file))) + '  ' + file,
    )
    writeFileSync(join(signed, 'SHA256SUMS'), checksums.join('\n') + '\n')
    renameSync(signed, join(outputs, 'signed'))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

if (import.meta.main) signRelease()
