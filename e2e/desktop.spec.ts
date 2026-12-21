import { test, expect, tap, button, noOverflow } from './fixtures'
import { fillField, lock, home, reopen } from './flows/vault'

test('W01 @smoke real saved details, desktop search, masking and phone lock', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await fillField(page, 'Employee ID', 'Example678')
  await reopen(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await tap(page, /^All information/)
  const input = page.getByLabel('Search information')
  await input.fill('NoMatchHere')
  await expect(button(page, /Career/)).toHaveCount(0)
  await input.fill('Career')
  await button(page, /Career/).press('Enter')
  await expect(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect(page.getByText('Example678', { exact: true })).toHaveCount(0)
  await tap(page, 'Reveal Employee ID')
  await expect(page.getByText('Example678', { exact: true })).toBeVisible()
  await tap(page, 'Hide Employee ID')
  await tap(page, 'Back to library')
  await page.setViewportSize({ width: 390, height: 844 })
  await lock(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByText('Northwind')).toHaveCount(0)
})
test('W02 @portable desktop help opens independently with no opener', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Help & support' }).click()
  const help = await popup
  await expect(help.getByRole('heading', { name: 'Help & FAQs', exact: true })).toBeVisible()
  expect(await help.evaluate(() => window.opener === null)).toBe(true)
  await help.close()
})
test('W03 U01 switch shells at the browser breakpoint without losing the session', async ({
  wallet: page,
}) => {
  for (const width of [320, 360, 390, 430, 759, 760, 1024, 1440, 390]) {
    await page.setViewportSize({ width, height: 844 })
    if (width < 760) await home(page)
    else await expect(page.getByRole('heading', { name: /Good afternoon/ })).toBeVisible()
    await noOverflow(page)
  }
})
test('W03 touch landscape and tablet layouts in browser mode', async ({ wallet: page }) => {
  for (const [width, height] of [
    [730, 350],
    [844, 390],
    [768, 1024],
    [1280, 850],
  ]) {
    await page.setViewportSize({ width, height })
    if (width < 760) await expect(button(page, 'Open Career')).toBeVisible()
    else await expect(page.getByRole('heading', { name: /Good afternoon/ })).toBeVisible()
    await noOverflow(page)
  }
})
