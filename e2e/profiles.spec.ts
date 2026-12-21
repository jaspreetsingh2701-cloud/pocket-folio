import { test, expect, button, tap } from './fixtures'
import { chooseCards, fillField, reopen, settings } from './flows/vault'
test('I02 I03 @portable profile names are unique and same-titled cards have isolated values', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'First Office')
  await reopen(page)
  await settings(page, 'Profiles')
  await tap(page, 'Add profile')
  await page.locator('#welcome-name').fill('  jaspreet ')
  await expect(page.getByRole('alert')).toContainText('different profile name')
  await chooseCards(page, 'Morgan')
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Tap to fill')).toBeVisible()
  await fillField(page, 'Company', 'Second Office')
  await reopen(page)
  await tap(page, 'Search')
  await page.getByRole('searchbox').fill('First Office')
  await expect(button(page, 'Open Career')).toHaveCount(0)
  await reopen(page)
  await settings(page, 'Profiles')
  await tap(page, 'Jaspreet')
  await tap(page, 'Open Career')
  await expect(button(page, 'Company First Office')).toBeVisible()
  await expect(page.getByText('Second Office')).toHaveCount(0)
})
