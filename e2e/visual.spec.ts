import { test, expect, tap, button, noOverflow } from './fixtures'
import { settings, reopen, fillField } from './flows/vault'

test('U01 wallet, career and action menu', async ({ wallet: page }) => {
  await expect(button(page, 'Open Career')).toBeVisible()
  await expect(page).toHaveScreenshot('home-light.png')
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await expect(page).toHaveScreenshot('career.png')
  await tap(page, 'More actions')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveScreenshot('card-menu.png')
})
test('U02 dark compact view, settings and narrow search', async ({ wallet: page }) => {
  await settings(page, 'Personalization')
  await tap(page, 'dark')
  await tap(page, 'Compact list')
  await expect(page).toHaveScreenshot('preferences-dark.png')
  await reopen(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await noOverflow(page)
  await expect(page).toHaveScreenshot('home-compact.png')
  await tap(page, 'Search')
  await expect(button(page, 'Open ID')).toBeVisible()
  await expect(page).toHaveScreenshot('search-compact.png')
})
test('U03 desktop overview', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(page.getByRole('link', { name: 'Help & support' })).toBeVisible()
  await expect(page).toHaveScreenshot('desktop.png')
})
