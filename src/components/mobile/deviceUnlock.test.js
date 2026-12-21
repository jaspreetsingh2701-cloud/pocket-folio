import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { restoreVaultSession, serializeVaultSession } from '../../security/vaultLifecycle.js'

// Use the real Capacitor dispatch and Web Crypto code, replacing only Android's native boundary.
const vaultId = crypto.randomUUID()
const vault = {
  version: 1,
  id: vaultId,
  passwordEnvelope: { wrappedKey: { vaultId } },
  recovery: { salt: 'test', wrappedKey: { vaultId, kind: 'recovery' } },
}
const randomKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
const stored = new Map()
const envelope = { wrapped: 'wrapped-by-android', nonce: 'unique-iv' }
const calls = []
let secret
let failure
globalThis.androidBridge = {}
globalThis.Capacitor = {
  PluginHeaders: [
    {
      name: 'VaultBiometrics',
      methods: ['status', 'enroll', 'unlock', 'remove'].map((name) => ({ name, rtype: 'promise' })),
    },
  ],
  async nativePromise(plugin, method, options) {
    assert.equal(plugin, 'VaultBiometrics')
    calls.push(method)
    if (method === 'status') return { status: 'ready' }
    if (method === 'remove') return
    assert.deepEqual(options, method === 'enroll' ? { vaultId } : { vaultId, ...envelope })
    if (failure) throw Object.assign(new Error('Prompt failed'), { code: failure })
    return { ...envelope, secret }
  },
}
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k) => stored.get(k) ?? null,
    setItem: (k, v) => stored.set(k, v),
    removeItem: (k) => stored.delete(k),
  },
})

const {
  enableDeviceUnlock,
  disableDeviceUnlock,
  deviceUnlockAvailability,
  deviceUnlockError,
  hasDeviceUnlock,
  unlockWithDevice,
} = await import('./deviceUnlock.ts')

beforeEach(() => {
  stored.clear()
  calls.length = 0
  failure = undefined
  secret = randomKey()
})

async function enroll() {
  const serialized = randomKey().replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  const session = await restoreVaultSession(vault, serialized)
  await enableDeviceUnlock(session)
  session.lock()
  return serialized
}

test('Android stores only sealed material and requests verification for every unlock', async () => {
  assert.equal(await deviceUnlockAvailability(), '')
  const key = await enroll()
  const [data] = stored.values()
  assert.deepEqual(JSON.parse(data).credential, envelope)
  assert.ok(!data.includes(key) && !data.includes(secret))
  assert.ok(hasDeviceUnlock(vaultId))
  assert.ok(!hasDeviceUnlock(crypto.randomUUID()))
  for (let i = 0; i < 2; i++) {
    const session = await unlockWithDevice(vault)
    assert.equal(await serializeVaultSession(session), key)
    session.lock()
  }
  await disableDeviceUnlock(vaultId)
  assert.deepEqual(calls, ['status', 'enroll', 'unlock', 'unlock', 'remove'])
  assert.ok(!hasDeviceUnlock(vaultId))
  await assert.rejects(unlockWithDevice(vault))
})

test('cancellation during setup leaves password access as the only option', async () => {
  failure = 'cancelled'
  await assert.rejects(enroll(), { code: 'cancelled' })
  assert.equal(stored.size, 0)
})

test('cancellation and lockout preserve enrollment while invalidation removes it', async () => {
  await enroll()
  for (const code of ['cancelled', 'locked_out', 'invalidated']) {
    failure = code
    await assert.rejects(unlockWithDevice(vault), { code })
    assert.match(deviceUnlockError({ code }), /vault password/)
    assert.equal(hasDeviceUnlock(vaultId), code !== 'invalidated')
  }
  assert.equal(calls.at(-1), 'remove')
})

test('the wrong device secret and a mismatched vault cannot open the saved session', async () => {
  await enroll()
  secret = randomKey()
  await assert.rejects(unlockWithDevice(vault), /Unable to decrypt/)
  const [[id, data]] = stored
  const registration = JSON.parse(data)
  registration.sealed.vaultId = crypto.randomUUID()
  stored.set(id, JSON.stringify(registration))
  await assert.rejects(unlockWithDevice(vault), /Unknown credential/)
  assert.deepEqual(calls, ['enroll', 'unlock'])
})
