import { test, expect, button, tap, noOverflow } from './fixtures'
import {
  beginSetup,
  chooseCards,
  enterPassword,
  fillField,
  home,
  password,
  reopen,
  settings,
} from './flows/vault'
import { related } from './flows/cards'

test('L10 setup validates names and creates an optional working checklist', async ({ page }) => {
  await beginSetup(page)
  const name = page.locator('#welcome-name')
  await name.fill('a'.repeat(31))
  await expect(button(page, 'Continue')).toBeDisabled()
  await name.fill('a'.repeat(30))
  await tap(page, 'Continue')
  await expect(button(page, /Skip and use/)).toHaveCount(0)
  const grocery = button(page, /^Grocery list/)
  await expect(grocery).toHaveAttribute('aria-pressed', 'false')
  for (const card of ['ID', 'Finance', 'Career', 'Vehicle', 'Home']) {
    const option = button(page, new RegExp('^' + card))
    await expect(option).toHaveAttribute('aria-pressed', 'true')
    await option.click()
  }
  await expect(button(page, 'Start with an empty wallet')).toBeVisible()
  await grocery.click()
  await tap(page, 'Create my wallet')
  await tap(page, 'Open Grocery list')
  const input = page.getByLabel('Add an item', { exact: true })
  await input.fill('a'.repeat(251))
  await expect(button(page, 'Add item')).toBeDisabled()
  await input.fill('Milk')
  await input.press('Enter')
  await reopen(page)
  await tap(page, 'Open Grocery list')
  await expect(button(page, 'Milk').first()).toBeVisible()
})

test('L11 @critical profile deletion verifies the password and never removes the last profile', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Keep this employer')
  await reopen(page)
  await settings(page, 'Profiles')
  await tap(page, 'Manage profile Jaspreet')
  await expect(button(page, 'Delete profile')).toHaveCount(0)
  await tap(page, 'Close')
  await tap(page, 'Add profile')
  await chooseCards(page, 'Work')
  await settings(page, 'Profiles')
  await tap(page, 'Manage profile Work')
  await tap(page, 'Rename profile')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Profile name').fill(' JASPREET ')
  await expect(button(dialog, 'Save changes')).toBeDisabled()
  await dialog.getByLabel('Profile name').fill('Family')
  await tap(dialog, 'Save changes')
  await tap(page, 'Manage profile Family')
  await tap(page, 'Delete profile')
  await expect(dialog).toContainText('cannot be undone')
  await dialog.getByLabel('Master password', { exact: true }).fill('Wrong123456!')
  await tap(dialog, 'Delete profile')
  await expect(dialog.getByRole('alert')).toBeVisible()
  await tap(dialog, 'Cancel')
  await tap(page, 'Manage profile Family')
  await tap(page, 'Delete profile')
  await dialog.getByLabel('Master password', { exact: true }).fill(password)
  await tap(dialog, 'Delete profile')
  await home(page)
  await reopen(page)
  await settings(page, 'Profiles')
  await expect(button(page, 'Manage profile Family')).toHaveCount(0)
  await expect(button(page, 'Jaspreet')).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Keep this employer')).toBeVisible()
})

test('L12 Career overview stays scoped while all profile details is secondary', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await expect(button(page, 'View all Career details')).toHaveCount(0)
  await expect(button(page, 'All profile details')).toHaveCount(0)
  await tap(page, 'Dismiss tip')
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Dismiss tip')).toHaveCount(0)
  await fillField(page, 'Company', 'Current firm')
  await related(page, 'Previous job')
  await fillField(page, 'Company', 'Earlier firm')
  await tap(page, 'View all Career details')
  await expect(page.getByText('Earlier firm', { exact: true })).toBeVisible()
  await expect(page.getByText('Current firm', { exact: true })).toBeVisible()
  await expect(page.getByText('Finance', { exact: true })).toHaveCount(0)
  await tap(page, 'Go back')
  await tap(page, 'More actions')
  await tap(page, 'All profile details')
  await expect(page.getByRole('heading', { name: 'All details' })).toBeVisible()
})

for (const [code, name, dir, finance, terms] of [
  ['es', 'Español', 'ltr', 'Finanzas', 'Condiciones'],
  ['fr', 'Français', 'ltr', 'Finances', 'Conditions'],
  ['ar', 'العربية', 'rtl', 'المال', 'الشروط'],
  ['ur', 'اردو', 'rtl', 'مالیات', 'شرائط'],
]) {
  test(
    'L13 ' + code + ' survives restart and keeps private text unchanged',
    async ({ wallet: page }) => {
      await page.setViewportSize({ width: 320, height: 680 })
      await settings(page, 'Personalization')
      await tap(page.getByRole('group', { name: 'App language' }), name)
      await expect(page.locator('html')).toHaveAttribute('dir', dir)
      await expect(page.locator('body')).toHaveCSS('direction', dir)
      await expect(page.locator('.language-choice button[lang=en]').first()).toHaveCSS(
        'direction',
        'ltr',
      )
      await expect(page.locator('.language-choice button[lang=ur]').first()).toHaveCSS(
        'direction',
        'rtl',
      )
      await noOverflow(page)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', code)
      await expect(page.locator('#vault-password')).toBeVisible()
      await expect(button(page, terms)).toBeVisible()
      await noOverflow(page)
      await enterPassword(page)
      await expect(page.locator('.folio-name')).toContainText('Jaspreet')
      await expect(page.locator('.folio-stack')).toContainText(finance)
      await noOverflow(page)
    },
  )
}
