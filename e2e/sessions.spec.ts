import { test, expect, tap, button, back } from './fixtures'
import { createVault, enterPassword, home, lock, reopen, settings } from './flows/vault'
import type { Page } from '@playwright/test'

async function visibility(page: Page, state: 'visible' | 'hidden') {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)
}
test('V04 @critical refresh retains this session, Back and new tabs stay locked', async ({
  wallet: page,
  context,
}) => {
  await reopen(page)
  const other = await context.newPage()
  await other.goto('/')
  await expect(button(other, 'Unlock vault')).toBeVisible()
  await other.close()
  await lock(page)
  await tap(page, 'Forgot your password?')
  await back(page)
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(button(page, 'Open ID')).toHaveCount(0)
})
test('V05 auto-lock counts time in the background, returning alone does not extend it', async ({
  page,
}) => {
  await page.clock.install()
  await createVault(page)
  await settings(page, 'Lock')
  await tap(page, /^Auto-lock,/)
  await page.getByRole('option', { name: '5 min', exact: true }).click()
  await visibility(page, 'hidden')
  await page.clock.fastForward(4 * 60_000)
  await visibility(page, 'visible')
  await expect(button(page, 'Lock vault')).toBeVisible()
  await visibility(page, 'hidden')
  await page.clock.fastForward(61_000)
  await visibility(page, 'visible')
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await enterPassword(page)
  await home(page)
})
test('V06 immediate background lock requires fresh authentication', async ({ wallet: page }) => {
  await settings(page, 'Lock')
  await page.getByRole('switch', { name: 'Lock when backgrounded' }).check()
  await visibility(page, 'hidden')
  await expect(button(page, 'Unlock vault')).toBeAttached()
  await visibility(page, 'visible')
  await expect(button(page, 'Unlock vault')).toBeVisible()
})
