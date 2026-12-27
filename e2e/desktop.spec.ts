import { test, expect, tap, button, noOverflow } from './fixtures'
import { addAttachment, fillField, lock, home, reopen } from './flows/vault'

test('W01 @smoke real saved details, desktop search, masking and phone lock', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await fillField(page, 'Employee ID', 'Example678')
  await reopen(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const input = page.getByLabel('Search cards and files')
  await input.fill('Example678')
  await expect(page.getByText('No matching cards.')).toBeVisible()
  await input.fill('NoMatchHere')
  await expect(button(page, /Career/)).toHaveCount(0)
  await input.fill('Northwind')
  await button(page, /Career/).press('Enter')
  await expect(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect(page.getByText('Example678', { exact: true })).toHaveCount(0)
  await tap(page, 'Reveal Employee ID')
  await expect(page.getByText('Example678', { exact: true })).toBeVisible()
  await tap(page, 'Hide Employee ID')
  await tap(page, 'Overview')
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
    else await expect(page.getByRole('heading', { name: /Welcome back, Jaspreet/ })).toBeVisible()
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
    else await expect(page.getByRole('heading', { name: /Welcome back, Jaspreet/ })).toBeVisible()
    await noOverflow(page)
  }
})

test('W04 @portable tablet split view edits persist on phones and lock hides the workspace', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 760, height: 980 })
  await tap(page, 'Open Career')
  const list = page.getByRole('region', { name: 'My cards' })
  await expect(button(list, 'Open Career')).toHaveAttribute('aria-current', 'true')
  const left = await list.boundingBox()
  const right = await button(page, 'Company Tap to fill').boundingBox()
  expect(left!.x + left!.width).toBeLessThan(right!.x)
  await noOverflow(page)
  await fillField(page, 'Company', 'Evergreen')
  await tap(list, 'Open ID')
  await expect(page.getByText('Evergreen')).toHaveCount(0)
  await tap(list, 'Open Career')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText('Evergreen')).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(page.getByText('Evergreen')).toBeVisible()
  await page.setViewportSize({ width: 1160, height: 820 })
  await tap(page, 'Lock vault')
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Workspace' })).toHaveCount(0)
  await expect(page.getByText('Evergreen')).toHaveCount(0)
})

test('W05 attachment on desktop is available in Files, Documents and search', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 1280, height: 920 })
  await tap(page, 'Open Career')
  await addAttachment(page, 'Company')
  await reopen(page)
  await tap(page, 'Open Career')
  await tap(page, 'Files (1)')
  const preview = 'Preview pocket-vault-192.png'
  await expect(button(page, preview)).toBeVisible()
  await tap(page, 'Details')
  await expect(button(page, preview)).toHaveCount(0)
  await tap(page, 'Documents')
  const input = page.getByLabel('Search cards and files')
  await input.fill('missing.pdf')
  await expect(page.getByText('No matching documents.')).toBeVisible()
  await input.fill('192.png')
  await tap(page, preview)
  await expect(page.getByRole('dialog', { name: 'pocket-vault-192.png' })).toBeVisible()
  await page.goBack()
  await tap(page, 'Overview')
  await input.fill('192.png')
  await expect(button(page, 'Open Career')).toBeVisible()
  await expect(button(page, preview)).toBeVisible()
})
