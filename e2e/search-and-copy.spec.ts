import { test, expect, tap, button, back } from './fixtures'
import { fillField, reopen, lock, enterPassword } from './flows/vault'
test('Q01 @portable search, no results and return to the previous query', async ({
  wallet: page,
}) => {
  await tap(page, 'Search')
  const search = page.getByRole('searchbox')
  await search.fill('nothing matches this')
  await expect(page.getByText('No matching cards or details.')).toBeVisible()
  await search.fill('Finance')
  await tap(page, 'Open Finance')
  await tap(page, 'More actions')
  await back(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await back(page)
  await expect(search).toHaveValue('Finance')
  await expect(button(page, 'Open Finance')).toBeVisible()
})
test('Q02 selection, copy indicator and denied clipboard access', async ({ wallet: page }) => {
  const writes: string[] = []
  await page.exposeFunction('recordCopy', (text: string) => writes.push(text))
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: Reflect.get(window, 'recordCopy'),
    }),
  )
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Demo Office')
  await fillField(page, 'Joining date', '2025-03-12')
  await expect(button(page, 'Copy Company')).toHaveCount(0)
  await tap(page, 'More actions')
  await tap(page, 'Select all filled details')
  await tap(page, 'Copy 2')
  const copied = page.locator('[data-copied=true]')
  await expect(copied).toHaveCount(2)
  expect(writes).toEqual(['Demo Office\n2025-03-12'])
  await expect(copied).toHaveCount(0)
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: async () => {
        throw new DOMException('Denied', 'NotAllowedError')
      },
    }),
  )
  await tap(page, 'Company Demo Office')
  await tap(page, 'Copy 1')
  await expect(page.getByText(/Couldn’t copy/).first()).toBeVisible()
  await expect(copied).toHaveCount(0)
  await tap(page, 'Clear')
})
test('Q03 private values require confirmation, are masked again and selection clears on lock', async ({
  wallet: page,
}) => {
  const writes: string[] = []
  await page.exposeFunction('recordCopy', (text: string) => writes.push(text))
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: Reflect.get(window, 'recordCopy'),
    }),
  )
  await tap(page, 'Open Career')
  await fillField(page, 'Employee ID', 'Sample48723')
  await tap(page, 'Reveal Employee ID')
  await expect(page.getByText('Sample48723', { exact: true })).toBeVisible()
  await expect(button(page, 'Reveal Employee ID')).toBeVisible({ timeout: 20000 })
  await expect(page.getByText('Sample48723', { exact: true })).toHaveCount(0)
  await page
    .locator('.detail-answer')
    .filter({ hasText: 'Employee ID' })
    .getByRole('button')
    .first()
    .click()
  await expect(button(page, 'Copy 1')).toHaveCount(0)
  await tap(page, 'Review')
  await tap(page, 'Copy 1 answer')
  await tap(page, 'Include and continue')
  await tap(page, 'Answers only')
  await expect(page.locator('[data-copied=true]').first()).toBeVisible()
  expect(writes).toEqual(['Sample48723'])
  await back(page)
  await lock(page)
  await enterPassword(page)
  await expect(button(page, 'Open Career')).toBeVisible()
  await expect(button(page, 'Review')).toHaveCount(0)
})
test('Q04 create and rename an answer set, reuse, cancel deletion and delete', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Atlas')
  await reopen(page)
  await tap(page, 'New set')
  const name = page.getByLabel('Set name')
  await name.fill('My answers')
  await page.getByRole('checkbox', { name: 'Company', exact: true }).check()
  await tap(page, 'Save set')
  await tap(page, 'Manage My answers')
  await tap(page, 'Rename or edit')
  await name.fill('Job history')
  await tap(page, 'Save changes')
  await tap(page, /^Job history/)
  await expect(page.getByText('Atlas', { exact: true }).first()).toBeVisible()
  await reopen(page)
  await tap(page, 'Grab a set')
  await tap(page, 'Manage Job history')
  await tap(page, 'Delete set')
  await tap(page, 'Cancel')
  await tap(page, 'Manage Job history')
  await tap(page, 'Delete set')
  await tap(page, 'Delete set')
  await reopen(page)
  await tap(page, 'Grab a set')
  await expect(button(page, 'Manage Job history')).toHaveCount(0)
})

test('Q01 all details filters across cards, masks secrets and restores the query on Back', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await fillField(page, 'Employee ID', 'Fictional456')
  await reopen(page)
  await tap(page, 'Open ID')
  await fillField(page, 'Full name', 'Example Owner')
  await reopen(page)
  await tap(page, /Jaspreet.s pocket/)
  await tap(page, 'Expand all')
  await expect(page.getByText('Example Owner', { exact: true })).toBeVisible()
  await expect(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect(page.getByText('Fictional456', { exact: true })).toHaveCount(0)
  await tap(page, 'Show sensitive details')
  await expect(page.getByText('Fictional456', { exact: true })).toBeVisible()
  await tap(page, 'Hide sensitive details')
  const query = page.getByLabel('Filter details')
  await query.fill('Company')
  await tap(page, 'Open card')
  await expect(button(page, 'Manage Company')).toBeVisible()
  await back(page)
  await expect(query).toHaveValue('Company')
})
