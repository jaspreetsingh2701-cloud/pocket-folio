import { test, expect, tap, button, back, noOverflow } from './fixtures'
import { createVault, settings, lock, enterPassword, reopen, home } from './flows/vault'
import { createList } from './flows/cards'

test('P04 @critical offline launch assets, public pages and install identity stay on the same origin', async ({
  wallet: page,
  context,
}) => {
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  const results = await page.evaluate(async () => {
    const manifest = await (await fetch('/manifest.webmanifest')).json()
    const urls = [
      '/',
      '/index.html',
      '/launch.js',
      '/privacy.html',
      '/contact.html',
      '/help.html',
      '/security.html',
      '/terms.html',
      '/delete-data.html',
      '/wallet.png',
      ...manifest.icons.map((i: { src: string }) => i.src),
    ]
    const statuses = await Promise.all(
      urls.map(async (url) => {
        const response = await fetch(url)
        return (
          response.ok &&
          new URL(response.url).origin === location.origin &&
          (await response.blob()).size > 0
        )
      }),
    )
    return {
      name: manifest.name,
      start: manifest.start_url,
      display: manifest.display,
      complete: statuses.every(Boolean),
    }
  })
  expect(results).toEqual({
    name: 'Pocket Vault',
    start: '/',
    display: 'standalone',
    complete: true,
  })
  await page.goto('/?source=home')
  await enterPassword(page)
  await home(page)
  await lock(page)
  await enterPassword(page)
  await home(page)
})

test('P05 offline list changes survive rotation, Back and reload without network', async ({
  wallet: page,
  context,
}) => {
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  await reopen(page)
  await createList(page, 'Trip', ['Passport', 'Keys', 'Toiletries'])
  const checked = page.getByRole('checkbox', { name: 'Check Keys' })
  await checked.check()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(checked).toBeChecked()
  await noOverflow(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await tap(page, 'Passport')
  await back(page)
  await expect(checked).toBeChecked()
  await reopen(page)
  await tap(page, 'Search')
  await tap(page, 'Open Trip')
  await expect(checked).toBeChecked()
})

test('P06 a previously cached scanner asset can be evicted and downloaded again', async ({
  wallet: page,
}) => {
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  const asset = await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('pocket-folio-shell-'))!
    const cache = await caches.open(name)
    const request = (await cache.keys()).find((r) => r.url.endsWith('.traineddata.gz'))!
    await cache.delete(request)
    return request.url
  })
  await page.reload()
  await enterPassword(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  expect(await page.evaluate(async (url) => !!(await caches.match(url)), asset)).toBe(true)
})

test('P07 service worker refusal is visible and leaves the vault usable online', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.serviceWorker, 'register', {
      value: async () => {
        throw new DOMException('Unavailable', 'SecurityError')
      },
    }),
  )
  await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/Offline setup is incomplete/)).toBeVisible()
  await reopen(page)
  await lock(page)
  await enterPassword(page)
  await home(page)
})

test('P08 @portable installed iOS mode suppresses the second splash and install offer', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }),
  )
  await createVault(page)
  await expect(page.locator('html')).toHaveAttribute('data-platform-launch', 'true')
  await settings(page, 'App')
  await expect(page.getByText('Installed PWA')).toBeVisible()
  await expect(button(page, 'Install Pocket Vault')).toHaveCount(0)
})

test('P09 an expired installation prompt fails gracefully and a fresh prompt works', async ({
  wallet: page,
}) => {
  await settings(page, 'App')
  for (const expired of [true, false]) {
    await page.evaluate((fail) => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
          prompt: async () => {
            if (fail) throw new DOMException('Prompt expired', 'InvalidStateError')
            window.dispatchEvent(new Event('appinstalled'))
          },
          userChoice: Promise.resolve({ outcome: 'accepted' }),
        }),
      )
    }, expired)
    await tap(page, 'Install Pocket Vault')
    if (expired) await expect(page.getByText(/Installation unavailable/)).toBeVisible()
  }
  await expect(button(page, 'Install Pocket Vault')).toHaveCount(0)
})

test('P10 @portable back through nested sheets and editors keeps the same private draft', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Vehicle')
  await tap(page, 'Add detail')
  const input = page.getByRole('textbox', { name: 'What do you want to save?' })
  await input.fill('Garage 928')
  await page.getByLabel('Hide this detail after saving').check()
  await tap(page, 'More options')
  await tap(page, /^Format,/)
  await back(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await back(page)
  await expect(input).toHaveValue('Garage 928')
  await expect(page.getByLabel('Hide this detail after saving')).toBeChecked()
  await back(page)
  await expect(button(page, 'Add detail')).toBeVisible()
  await back(page)
  await home(page)
  expect(page.url()).not.toContain('Garage')
  expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('928')
})

test('P11 @critical installed Android PWA keeps no tab key and reloads locked offline', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    const query = window.matchMedia.bind(window)
    window.matchMedia = (media) => {
      const result = query(media)
      if (media === '(display-mode: standalone)')
        Object.defineProperty(result, 'matches', { value: true })
      return result
    }
  })
  await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await expect(button(page, 'Install Pocket Vault')).toHaveCount(0)
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).some((k) => k.startsWith('pocket-folio-session:')),
    ),
  ).toBe(false)
  await context.setOffline(true)
  await page.reload()
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await enterPassword(page)
  await home(page)
})

test('P12 a same-origin popup cannot reuse the opener’s cloned session', async ({
  wallet: page,
}) => {
  const opened = page.waitForEvent('popup')
  await page.evaluate(() => {
    window.open('/', '_blank')
  })
  const popup = await opened
  try {
    await expect(button(popup, 'Unlock vault')).toBeVisible()
    await expect(button(popup, 'Open ID')).toHaveCount(0)
    await popup.reload()
    await expect(button(popup, 'Unlock vault')).toBeVisible()
  } finally {
    await popup.close()
  }
  await reopen(page)
})
