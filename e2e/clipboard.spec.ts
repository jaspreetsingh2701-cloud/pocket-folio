import type { Page } from '@playwright/test'
import { test, expect, tap, button, back, noOverflow } from './fixtures'
import { createVault, enterPassword, fillField, home, lock, reopen, settings } from './flows/vault'

// Do not read or change the developer's system clipboard.
async function isolateClipboard(page: Page) {
  await page.addInitScript(() => {
    let value = ''
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async readText() {
          return value
        },
        async writeText(text: string) {
          value = text
        },
      },
    })
  })
}

async function copyCompany(page: Page) {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Test office')
  await tap(page, 'Company Test office')
  await tap(page, 'Copy 1')
  await expect(page.locator('[data-copied=true]')).toHaveCount(1)
}

const clipboardText = (page: Page) => page.evaluate(() => navigator.clipboard.readText())

test('Q05 @critical offline PWA clears the current answer on lock', async ({ page, context }) => {
  await isolateClipboard(page)
  await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  await page.reload()
  await enterPassword(page)
  await home(page)
  await copyCompany(page)
  expect(await clipboardText(page)).toBe('Test office')
  await back(page)
  await lock(page)
  await expect.poll(() => clipboardText(page)).toBe('')
})

test('Q06 @critical a recovery copy expires even when answer clearing is off', async ({ page }) => {
  await page.clock.install()
  await isolateClipboard(page)
  await page.addInitScript(() =>
    localStorage.setItem('pocket-folio-preferences', JSON.stringify({ clipboardSeconds: 0 })),
  )
  await page.goto('/')
  await enterPassword(page)
  await expect(page.getByText(/Other apps may see copied keys/)).toBeVisible()
  await tap(page, 'Copy recovery key')
  await expect(button(page, 'Copied')).toBeVisible()
  expect((await clipboardText(page)).length).toBeGreaterThan(0)
  await page.clock.fastForward(31000)
  await expect.poll(() => clipboardText(page)).toBe('')
  await noOverflow(page)
})

test('Q07 clipboard delay defaults to 30 seconds and preserves Off across reload', async ({
  page,
}) => {
  await isolateClipboard(page)
  await createVault(page)
  await settings(page, 'Security')
  await tap(page, 'Clear clipboard, 30 seconds')
  await expect(page.getByRole('option')).toHaveText([
    'Off',
    '15 seconds',
    '30 seconds',
    '60 seconds',
    '120 seconds',
  ])
  await page.getByRole('option', { name: 'Off', exact: true }).click()
  await reopen(page)
  await settings(page, 'Security')
  await expect(button(page, 'Clear clipboard, Off')).toBeVisible()
  await tap(page, 'Go back')
  await tap(page, 'Go back')
  await copyCompany(page)
  await back(page)
  await lock(page)
  expect(await clipboardText(page)).toBe('Test office')
})

test('Q08 denied cleanup warns on the lock screen without exposing the answer', async ({
  page,
}) => {
  await isolateClipboard(page)
  await createVault(page)
  await copyCompany(page)
  await page.evaluate(() => {
    navigator.clipboard.readText = () =>
      Promise.reject(new DOMException('Denied', 'NotAllowedError'))
  })
  await back(page)
  await lock(page)
  await expect(page.getByText(/Couldn’t clear the clipboard/)).toBeVisible()
  await expect(page.getByText('Test office')).toHaveCount(0)
})
