import { test, expect, tap, button } from './fixtures'
import { reopen } from './flows/vault'
import { createList } from './flows/cards'

test('L01 @portable multiline entry, blank lines, duplicate items and check order', async ({
  wallet: page,
}) => {
  await createList(page, 'Shopping', ['Milk', '', 'Bread', 'Milk', '  '])
  const items = page.locator('.list-word span')
  await expect(items).toHaveText(['Milk', 'Bread', 'Milk'])
  const positions = () =>
    items.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().y))
  const before = await positions()
  await page.getByRole('checkbox', { name: 'Check Bread' }).check()
  expect(await positions()).toEqual(before)
  await reopen(page)
  await tap(page, 'Search')
  await tap(page, 'Open Shopping')
  await expect(items).toHaveText(['Milk', 'Bread', 'Milk'])
  await expect(page.getByRole('checkbox', { name: 'Check Bread' })).toBeChecked()
})
test('L02 categories, notes, undo and list switching', async ({ wallet: page }) => {
  await createList(page, 'Shopping', ['Milk', 'Bread', 'Coffee beans'])
  await tap(page, 'Category for Milk')
  await tap(page, 'Dairy')
  await tap(page, 'Category for Bread')
  await tap(page, 'New category')
  await page.getByLabel('Category name', { exact: true }).fill('Bakery')
  await tap(page, 'Coffee')
  await tap(page, 'Create and move item')
  await tap(page, 'Group by category')
  await expect(page.getByText('Bakery', { exact: true })).toBeVisible()
  await tap(page, 'Original order')
  await tap(page, 'Bread')
  await tap(page, 'Remove item')
  await tap(page, 'Undo')
  await expect(page.locator('.list-word span')).toHaveText(['Milk', 'Bread', 'Coffee beans'])
  await tap(page, 'Coffee beans')
  await page.getByPlaceholder('Size, brand or a reminder').fill('Medium roast')
  await tap(page, 'Save')
  await tap(page, 'New list')
  await page.getByLabel('Add an item', { exact: true }).fill('Parcel')
  await page.getByLabel('Add an item', { exact: true }).press('Enter')
  await tap(page, 'My lists')
  await tap(page, 'Open Shopping')
  await expect(button(page, 'Bread')).toBeVisible()
  await reopen(page)
  await tap(page, 'Search')
  await page.getByRole('searchbox').fill('Medium roast')
  await tap(page, 'Open Shopping')
  await expect(page.getByText('Medium roast')).toBeVisible()
})

test('L03 create a long checklist from All cards, edit its last row and reopen', async ({
  wallet: page,
}) => {
  await tap(page, 'All cards')
  const items = Array.from({ length: 100 }, (_, index) => 'Item ' + (index + 1))
  await createList(page, 'Inventory', items)
  await page.getByRole('checkbox', { name: 'Check Item 100', exact: true }).check()
  await reopen(page)
  await tap(page, 'Search')
  await tap(page, 'Open Inventory')
  await expect(page.locator('.list-word span')).toHaveText(items)
  await expect(page.getByRole('checkbox', { name: 'Check Item 100', exact: true })).toBeChecked()
})
test('L03 list and standard cards have equal dimensions in search', async ({ wallet: page }) => {
  await createList(page, 'Groceries', ['Tea'])
  await reopen(page)
  await tap(page, 'Search')
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 800 })
    const a = await button(page, 'Open Groceries').boundingBox()
    const b = await button(page, 'Open ID').boundingBox()
    expect(a?.width).toBe(b?.width)
    expect(a?.height).toBe(b?.height)
    expect(a!.width / a!.height).toBeCloseTo(85.6 / 53.98, 1)
  }
})
