import type { Page } from '@playwright/test'
import { test, expect, button, tap } from './fixtures'
import {
  createVault,
  enterPassword,
  settings,
  home,
  lock,
  password,
  fillField,
} from './flows/vault'

// Only replace the Capacitor transport. The production UI, storage, encryption and
// Android adapters run unchanged. Device tests cover the real Java plugins separately.
type Call = { plugin: string; method: string; data: Record<string, unknown> }
type Reply = { code?: string; [key: string]: unknown }

async function android(page: Page, handle: (call: Call) => Reply) {
  const calls: Call[] = []
  await page.exposeFunction('replyToPlugin', (call: Call) => {
    calls.push(call)
    return handle(call)
  })
  await page.addInitScript(() => {
    const plugins = {
      VaultPrint: ['print'],
      VaultBiometrics: ['status', 'enroll', 'unlock', 'remove'],
      SensitiveClipboard: ['write', 'clearIfOwned'],
      DeviceCalendar: ['open'],
      DeviceBackup: ['append', 'deliver'],
      AppInfo: ['getInfo'],
    }
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        isNativePlatform: () => true,
        PluginHeaders: Object.entries(plugins).map(([name, methods]) => ({
          name,
          methods: methods.map((name) => ({ name, rtype: 'promise' })),
        })),
        async nativePromise(plugin: string, method: string, data: Call['data'] = {}) {
          const reply = await (
            window as typeof window & { replyToPlugin: (call: Call) => Promise<Reply> }
          ).replyToPlugin({ plugin, method, data })
          if (reply.code)
            throw Object.assign(new Error('Device handoff failed'), { code: reply.code })
          return reply
        },
      },
    })
  })
  await createVault(page)
  return calls
}

test('N08 Android clears a sensitive copy by token without sending the answer again', async ({
  page,
}) => {
  const calls = await android(page, ({ plugin }) =>
    plugin === 'SensitiveClipboard' ? { token: 'test-token' } : {},
  )
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Test office')
  await tap(page, 'Company Test office')
  await tap(page, 'Copy 1')
  await expect(page.locator('[data-copied=true]')).toHaveCount(1)
  await tap(page, 'Go back')
  await lock(page)
  await expect
    .poll(() => calls.filter((call) => call.plugin === 'SensitiveClipboard'))
    .toEqual([
      { plugin: 'SensitiveClipboard', method: 'write', data: { text: 'Test office' } },
      { plugin: 'SensitiveClipboard', method: 'clearIfOwned', data: { token: 'test-token' } },
    ])
})

test('N01 Android cold WebView restart ignores tab credentials and uses the bundled shell', async ({
  page,
}) => {
  await android(page, ({ plugin }) =>
    plugin === 'AppInfo'
      ? { version: '1.2.3', build: 42, debug: true, updatedAt: 1800000000000, playStore: false }
      : {},
  )
  await settings(page, 'App')
  const info = page.getByRole('region', { name: 'App information' })
  await expect(info.locator('dd')).toHaveText(['1.2.3', '42', 'Android', 'Debug', 'Jan 15, 2027'])
  await expect(info.getByText(/Install over this copy/)).toHaveCount(0)
  await expect(button(page, 'Check for updates')).toHaveCount(0)
  await expect(page.getByText('App files are installed on this device.')).toBeVisible()
  await expect(button(page, 'Install Pocket Vault')).toHaveCount(0)
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
  ).toBe(0)
  await page.reload()
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await enterPassword(page)
  await home(page)
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).some((k) => k.startsWith('pocket-folio-session:')),
    ),
  ).toBe(false)
})

for (const [status, message] of [
  ['not_enrolled', 'Set up a fingerprint'],
  ['unsupported', 'no biometric sensor'],
  ['unavailable', 'Biometrics are unavailable'],
  ['update_required', 'Install the Android security update'],
]) {
  test('N02 Android device unlock unavailable with ' + status, async ({ page }) => {
    await android(page, () => ({ status }))
    await settings(page, 'Security')
    await expect(page.getByText(new RegExp(message))).toBeVisible()
    await expect(page.getByRole('switch', { name: 'Device unlock' })).toBeDisabled()
    await page.reload()
    await expect(button(page, 'Unlock with biometrics')).toHaveCount(0)
    await enterPassword(page)
    await home(page)
  })
}

test('N03 @critical biometric rejection, cancellation, lockout and invalidation retain password access', async ({
  page,
}) => {
  const secret = Buffer.alloc(32, 17).toString('base64')
  let failure = ''
  const calls = await android(page, ({ method }) => {
    if (method === 'status') return { status: 'ready' }
    if (method === 'unlock' && failure) return { code: failure }
    if (method === 'remove') return {}
    return { secret, wrapped: 'test-envelope', nonce: 'test-nonce' }
  })
  await settings(page, 'Security')
  const toggle = page.getByRole('switch', { name: 'Device unlock' })
  await toggle.click()
  const sheet = page.getByRole('dialog', { name: 'Device unlock' })
  const entry = sheet.getByLabel('Vault password', { exact: true })
  await entry.fill('incorrect')
  await tap(sheet, 'Set up device unlock')
  await expect(sheet.getByRole('alert')).toContainText('Could not verify')
  expect(calls.some((c) => c.method === 'enroll')).toBe(false)
  await entry.fill(password)
  await tap(sheet, 'Set up device unlock')
  await expect(toggle).toBeChecked()
  expect(await page.evaluate((s) => JSON.stringify(localStorage).includes(s), secret)).toBe(false)
  await page.reload()
  await tap(page, 'Unlock with biometrics')
  await home(page)
  await lock(page)
  for (const [code, message] of [
    ['cancelled', 'cancelled'],
    ['locked_out', 'locked biometric'],
    ['invalidated', 'access has changed'],
  ]) {
    failure = code
    await tap(page, 'Unlock with biometrics')
    await expect(page.getByRole('alert')).toContainText(message)
    await expect(page.locator('#vault-password')).toBeFocused()
    await expect(button(page, 'Open ID')).toHaveCount(0)
  }
  await enterPassword(page)
  await settings(page, 'Security')
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.reload()
  await expect(button(page, 'Unlock with biometrics')).toHaveCount(0)
  expect(calls.filter((c) => c.method === 'remove')).toHaveLength(1)
})

test('N04 phone calendar failure offers alternatives and retry only sends the visible event', async ({
  page,
}) => {
  let fail = true
  const calls = await android(page, () => (fail ? { code: 'unavailable' } : {}))
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Private employer')
  await tap(page, 'More actions')
  await tap(page, 'Schedule')
  await page.getByPlaceholder('e.g. Check-up').fill('Visit')
  await page.getByPlaceholder('Place, address or Maps link').fill('Clinic')
  await tap(page, 'Save event')
  await tap(page, 'Add to calendar')
  await tap(page, 'Phone calendar')
  await expect(page.getByText(/Could not open the phone calendar/)).toBeVisible()
  await expect(button(page, 'Download .ics')).toBeVisible()
  fail = false
  await tap(page, 'Phone calendar')
  await expect(page.getByRole('dialog', { name: 'Add to calendar' })).toBeHidden()
  const drafts = calls.filter((c) => c.plugin === 'DeviceCalendar')
  expect(drafts).toHaveLength(2)
  const { startsAt, endsAt } = drafts[0].data
  expect(Number(endsAt)).toBeGreaterThan(Number(startsAt))
  for (const call of drafts)
    expect(call.data).toEqual({ title: 'Visit', location: 'Clinic', startsAt, endsAt })
})

test('N05 cancelled, failed and chooser handoffs keep the same encrypted backup available for retry', async ({
  page,
}) => {
  const results = ['cancelled', 'failed', 'chooser', 'saved']
  const calls = await android(page, ({ method }) => {
    if (method !== 'deliver') return {}
    const result = results.shift()
    return result === 'failed' ? { code: 'unavailable' } : { result }
  })
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Synthetic specimen')
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
  await page.reload()
  await enterPassword(page)
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  for (const [action, feedback] of [
    ['Save to device', 'Saving cancelled'],
    ['Save to device', 'Couldn’t save this backup'],
    ['Share with another app', 'Choose an app to finish sharing'],
    ['Save to device', 'Encrypted backup saved'],
  ]) {
    await expect(page.getByText(/Last backup ·/)).toHaveCount(0)
    await tap(page, action)
    await expect(page.getByText(new RegExp(feedback))).toBeVisible()
  }
  await expect(page.getByText(/Last backup ·/)).toBeVisible()
  const chunks = calls.filter((c) => c.method === 'append')
  expect(chunks).toHaveLength(4)
  const bytes = Buffer.from(String(chunks[0].data.data), 'base64')
  expect(bytes.toString()).not.toContain('Synthetic specimen')
  expect(bytes.length).toBeGreaterThan(0)
  for (const chunk of chunks) expect(chunk.data).toEqual(chunks[0].data)
  for (const call of calls.filter((c) => c.method === 'deliver'))
    expect(call.data.size).toBe(bytes.length)
})

test('N06 Android Back prioritizes a sheet, then its screen, and only delegates at home', async ({
  page,
}) => {
  await android(page, () => ({}))
  const nativeBack = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('pocket-vault-back', { cancelable: true })))
  await tap(page, 'Open Career')
  await tap(page, 'More actions')
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await nativeBack()).toBe(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Add detail')).toBeVisible()
  expect(await nativeBack()).toBe(true)
  await home(page)
  expect(await nativeBack()).toBe(false)
  await settings(page, 'Security')
  expect(await nativeBack()).toBe(true)
  await expect(button(page, 'Security')).toBeVisible()
})

test('N07 Play installs link to the store and a missing Android bridge falls back to bundled details', async ({
  page,
}) => {
  let unavailable = false
  await android(page, ({ plugin }) => {
    if (plugin !== 'AppInfo') return {}
    if (unavailable) return { code: 'UNIMPLEMENTED' }
    return { version: '1.2.3', build: 42, debug: false, updatedAt: 1800000000000, playStore: true }
  })
  await settings(page, 'App')
  const info = page.getByRole('region', { name: 'App information' })
  await expect(info.getByText('Internal')).toBeVisible()
  await expect(info.getByRole('link')).toHaveAttribute(
    'href',
    'https://play.google.com/store/apps/details?id=com.pocketfolio.app',
  )
  unavailable = true
  await page.reload()
  await enterPassword(page)
  await home(page)
  await settings(page, 'App')
  await expect(info.getByText('Unknown')).toBeVisible()
  await expect(info.getByText('Built on')).toBeVisible()
  await expect(info.getByRole('link')).toHaveCount(0)
})

test('N09 Android printing hands off only the chosen preview and supports retry', async ({
  page,
}) => {
  let fail = true
  const calls = await android(page, ({ plugin }) =>
    plugin === 'VaultPrint' && fail ? { code: 'unavailable' } : {},
  )
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Example <Company>')
  await fillField(page, 'Job title', 'Excluded role')
  await fillField(page, 'Employee ID', 'Secret9876')
  await tap(page, 'More actions')
  await tap(page, 'Save as PDF')
  await page.getByRole('checkbox', { name: /Company/ }).check()
  await tap(page, 'Preview PDF (1)')
  await tap(page, 'Save as PDF / Print')
  await expect(page.getByText(/Printing unavailable/)).toBeVisible()
  fail = false
  await tap(page, 'Save as PDF / Print')
  await expect(page.getByText(/Printing unavailable/)).toHaveCount(0)
  const prints = calls.filter((call) => call.plugin === 'VaultPrint')
  expect(prints).toHaveLength(2)
  for (const call of prints) {
    expect(call.data.html).toContain('Example &lt;Company&gt;')
    expect(call.data.html).not.toMatch(/Secret9876|Excluded role|Employee ID|Job title|<script/i)
  }
})
