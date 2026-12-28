import { test, tap, expect, button, back, noOverflow } from './fixtures'
import { settings, reopen } from './flows/vault'
import manifest from '../package.json' with { type: 'json' }

test('H01 @portable legal navigation before unlock preserves draft and contact links omit vault content', async ({
  page,
}) => {
  await page.goto('/')
  const input = page.locator('#vault-password')
  await input.fill('sample input')
  await tap(page, 'Privacy')
  await tap(page, 'Contact us')
  const links = page.getByRole('dialog', { name: 'Contact us' }).getByRole('link')
  await expect(links).toHaveCount(5)
  for (const link of await links.all()) {
    const href = new URL((await link.getAttribute('href'))!)
    expect(href.protocol).toBe('mailto:')
    expect([...href.searchParams.keys()]).toEqual(['subject'])
    expect(href.searchParams.get('subject')).not.toContain('sample input')
  }
  await back(page)
  await expect(page.getByRole('dialog', { name: 'Privacy Policy' })).toBeVisible()
  await back(page)
  await expect(input).toHaveValue('sample input')
  await tap(page, 'Terms')
  await expect(page.getByRole('dialog', { name: 'Terms & Conditions' })).toBeVisible()
  await tap(page, 'Close')
  await expect(input).toHaveValue('sample input')
})
test('H02 help is available offline from Settings and lock screen', async ({
  wallet: page,
  context,
}) => {
  await settings(page, 'App')
  await expect(page.getByText(/Ready offline/)).toBeVisible({ timeout: 30000 })
  await reopen(page)
  await context.setOffline(true)
  await settings(page, 'Help & legal')
  for (const name of [
    'Help & FAQs',
    'Delete your data',
    'Terms & Conditions',
    'Security & recovery',
    'Privacy Policy',
    'Contact us',
  ]) {
    await tap(page, name)
    const panel = page.getByRole('dialog', { name, exact: true })
    await expect(panel).toBeVisible()
    await noOverflow(page)
    await tap(panel, 'Go back')
  }
  await tap(page, 'Close')
  await tap(page, 'Lock vault')
  await tap(page, 'Help & contact')
  await tap(page, 'Security & recovery')
  await tap(page, 'Close')
  await expect(button(page, 'Unlock vault')).toBeVisible()
  for (const path of ['help', 'security', 'privacy', 'terms', 'delete-data', 'contact']) {
    const response = await page.goto('/' + path + '.html')
    expect(response?.ok()).toBe(true)
    await expect(page.locator('nav a')).toHaveCount(6)
    await expect(page.locator('script')).toHaveCount(0)
    await noOverflow(page)
  }
})
test('H03 @portable category creation, rename and confirmed deletion', async ({ wallet: page }) => {
  await settings(page, 'Categories')
  await page.getByLabel('New category name').fill('Demo')
  await tap(page, 'Add')
  await tap(page, 'Rename Demo')
  await page.getByLabel('Category name', { exact: true }).fill('Family')
  await tap(page, 'Save changes')
  await tap(page, 'Delete Family')
  await tap(page, 'Delete category')
  await reopen(page)
  await settings(page, 'Categories')
  await expect(button(page, 'Delete Family')).toHaveCount(0)
})
test('H03-layout shared compact mode and appearance across Home, Search and All cards', async ({
  wallet: page,
}) => {
  await settings(page, 'Personalization')
  await tap(page, 'Bordeaux')
  await tap(page, 'dark')
  await tap(page, 'Compact list')
  await page.getByRole('switch', { name: 'Larger text' }).check()
  await reopen(page)
  const id = button(page, 'Open ID')
  for (const route of ['Home', 'Search', 'All cards']) {
    if (route !== 'Home') await tap(page, route)
    await expect(id).toHaveClass(/compact-card/)
    await noOverflow(page)
    if (route !== 'Home') await back(page)
  }
  await settings(page, 'Personalization')
  await expect(button(page, 'dark')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('switch', { name: 'Larger text' })).toBeChecked()
  await tap(page, 'Cards')
  await expect(button(page, 'Bordeaux')).toHaveAttribute('aria-pressed', 'true')
})
test('H03 install prompt cancellation and completed installation', async ({ wallet: page }) => {
  await settings(page, 'App')
  await page.evaluate(() => {
    window.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: async () => {
          document.documentElement.dataset.prompted = 'yes'
        },
        userChoice: Promise.resolve({ outcome: 'dismissed' }),
      }),
    )
  })
  await tap(page, 'Install Pocket Vault')
  await expect(page.locator('html')).toHaveAttribute('data-prompted', 'yes')
  await expect(button(page, 'Install Pocket Vault')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(button(page, 'Install Pocket Vault')).toHaveCount(0)
})

test('H04 app version, support copy and offline update checks', async ({
  wallet: page,
  context,
}) => {
  const release = await (await page.request.get('/version.json')).json()
  const { version } = manifest
  expect(release.version).toBe(version)
  expect(release.channel).toBe('internal')
  expect(release.build).toBeGreaterThan(0)
  await page.setViewportSize({ width: 320, height: 640 })
  await settings(page, 'App')
  const info = page.getByRole('region', { name: 'App information' })
  await expect(info.locator('dd')).toHaveText([
    version,
    String(release.build),
    'Web browser',
    'Internal',
    /.+/,
  ])
  await noOverflow(page)
  const copied: string[] = []
  await page.exposeFunction('recordCopy', (value: string) => copied.push(value))
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: Reflect.get(window, 'recordCopy'),
    })
  })
  await tap(info, 'Copy app information')
  await expect(info.getByText('App information copied.')).toBeVisible()
  expect(copied).toEqual([
    [
      'Pocket Vault',
      'Version: ' + version,
      'Build: ' + release.build,
      'Platform: Web browser',
      'Environment: Internal',
      'Built on: ' + (await info.locator('dd').last().textContent()),
    ].join('\n'),
  ])
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject() })
  })
  await tap(info, 'Copy app information')
  await expect(info.getByText(/Clipboard unavailable/)).toBeVisible()
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  await tap(info, 'Check for updates')
  await expect(info.getByText(/Could not check/)).toBeVisible()
  await context.setOffline(false)
  await tap(info, 'Check for updates')
  await expect(info.getByText('Pocket Vault is up to date.')).toBeVisible()
})
