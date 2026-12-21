import { test, expect, tap, button, noOverflow } from './fixtures'
import { createVault, reopen, settings } from './flows/vault'

test('U02 keyboard picker, Escape and focus return', async ({ wallet: page }) => {
  await settings(page, 'Lock')
  const picker = button(page, /^Auto-lock,/)
  await picker.press('Enter')
  const active = page.getByRole('option', { selected: true })
  await expect(active).toBeFocused()
  await active.press('Home')
  await page.keyboard.press('Enter')
  await expect(picker).toHaveAccessibleName('Auto-lock, 5 min')
  await picker.press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(picker).toBeFocused()
})
test('U03 long names, large text and narrow settings panels', async ({ page }) => {
  await createVault(page, 'A very long synthetic profile name')
  await page.setViewportSize({ width: 320, height: 568 })
  await settings(page, 'Personalization')
  await page.getByRole('switch', { name: 'Larger text' }).check()
  await reopen(page)
  await noOverflow(page)
  for (const section of [
    'Personalization',
    'Categories',
    'Data',
    'Storage',
    'Security',
    'Lock',
    'App',
    'Profiles',
    'Document expiry',
  ]) {
    await settings(page, section)
    await expect(page.getByRole('heading', { name: section, exact: true }).first()).toBeVisible()
    await noOverflow(page)
    await reopen(page)
  }
})
test('U01 standard card dimensions across detail, All cards and search', async ({
  wallet: page,
}) => {
  for (const view of ['All cards', 'Search']) {
    await tap(page, view)
    const card = button(page, 'Open ID')
    const box = await card.boundingBox()
    expect(box!.width / box!.height).toBeCloseTo(85.6 / 53.98, 1)
    await card.click()
    await expect(button(page, 'Manage Full name')).toBeVisible()
    await noOverflow(page)
    await reopen(page)
  }
})
