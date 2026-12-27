import { test, expect, tap, button, dragByTouch, noOverflow } from './fixtures'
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
  await tap(page, 'Milk')
  await tap(page, 'Move to category')
  await tap(page, 'Dairy')
  await tap(page, 'Bread')
  await tap(page, 'Move to category')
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
  await tap(page, 'Edit item')
  await page.getByPlaceholder('Size, brand or other details').fill('Medium roast')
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

test('L04 drag and keyboard moves preserve checks across a reload', async ({ wallet: page }) => {
  await createList(page, 'Errands', ['Bread', 'Milk', 'Coffee'])
  const rows = page.locator('.list-word span')
  await page.getByRole('checkbox', { name: 'Check Bread' }).check()
  const from = await button(page, 'Move Bread').boundingBox()
  const coffee = button(page, 'Move Coffee')
  const to = await coffee.boundingBox()
  await page.mouse.move(from!.x + 14, from!.y + 16)
  await page.mouse.down()
  await page.mouse.move(to!.x + 14, to!.y + 16, { steps: 12 })
  await expect(page.locator('.list-drag-preview')).toHaveText('Bread')
  await expect.poll(async () => (await coffee.boundingBox())!.y).toBeLessThan(to!.y - 10)
  await page.mouse.up()
  await expect(rows).toHaveText(['Milk', 'Coffee', 'Bread'])
  await expect(page.locator('.list-drag-preview')).toHaveCount(0)
  const handle = button(page, 'Move Milk')
  const before = await coffee.boundingBox()
  await handle.press('Space')
  await expect(page.locator('.list-drag-preview')).toHaveText('Milk')
  await expect(handle).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowDown')
  await expect.poll(async () => (await coffee.boundingBox())!.y).toBeLessThan(before!.y - 10)
  await page.keyboard.press('Space')
  await expect(rows).toHaveText(['Coffee', 'Milk', 'Bread'])
  await reopen(page)
  await tap(page, 'Search')
  await tap(page, 'Open Errands')
  await expect(rows).toHaveText(['Coffee', 'Milk', 'Bread'])
  await expect(page.getByRole('checkbox', { name: 'Check Bread' })).toBeChecked()
})

test('L05 @portable item reminder links to the correct duplicate and can be edited or removed', async ({
  wallet: page,
}) => {
  await createList(page, 'Shopping', ['Milk', 'Milk'])
  await button(page, 'Milk').last().click()
  await tap(page, 'Set reminder')
  await expect(button(page, 'Type, Reminder')).toBeVisible()
  await expect(page.getByPlaceholder('e.g. Check-up')).toHaveValue('Milk')
  const date = page.locator('input[type=datetime-local]')
  await date.fill('2035-12-23T09:15')
  await tap(page, 'Save event')
  await tap(page, 'Open Shopping')
  const times = page.locator('.list-items .item-reminder')
  await expect(times).toHaveCount(1)
  await expect(page.locator('.list-items > div').last().locator('.item-reminder')).toBeVisible()
  await button(page, 'Milk').last().click()
  await tap(page, 'Remove item')
  await expect(times).toHaveCount(0)
  await tap(page, 'Undo')
  await expect(times).toHaveCount(1)
  await button(page, 'Milk').last().click()
  await tap(page, 'Edit reminder')
  await expect(date).toHaveValue('2035-12-23T09:15')
  await date.fill('2035-12-24T11:15')
  await tap(page, 'Save event')
  await reopen(page)
  await tap(page, 'Schedule')
  await expect(page.locator('article')).toHaveCount(1)
  await tap(page, 'Edit Milk')
  await expect(date).toHaveValue('2035-12-24T11:15')
  await page.goBack()
  await tap(page, 'Delete Milk')
  await tap(page, 'Delete')
  await tap(page, 'Go back')
  await tap(page, 'Search')
  await tap(page, 'Open Shopping')
  await expect(button(page, 'Milk')).toHaveCount(2)
  await expect(times).toHaveCount(0)
})

test('L06 touchscreen drag on a narrow phone moves an item without toggling it', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await createList(page, 'Groceries', [
    'Freshly ground coffee beans',
    'Milk',
    'Whole grain bread',
    'Pick up prescription',
  ])
  await noOverflow(page)
  await dragByTouch(
    page,
    button(page, 'Move Freshly ground coffee beans'),
    button(page, 'Move Whole grain bread'),
    page.locator('.list-drag-preview'),
  )
  await expect(page.locator('.list-word span')).toHaveText([
    'Milk',
    'Whole grain bread',
    'Freshly ground coffee beans',
    'Pick up prescription',
  ])
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
})

test('L07 @portable grouped moves preserve other category positions', async ({ wallet: page }) => {
  await createList(page, 'Weekly', ['Yogurt', 'Soap', 'Cheese'])
  for (const item of ['Yogurt', 'Cheese']) {
    await tap(page, item)
    await tap(page, 'Move to category')
    await tap(page, 'Dairy')
  }
  await tap(page, 'Group by category')
  await tap(page, 'Cheese')
  await tap(page, 'Move up')
  await tap(page, 'Original order')
  await expect(page.locator('.list-word span')).toHaveText(['Cheese', 'Soap', 'Yogurt'])
  await expect(page.locator('.list-word small')).toHaveText(['Dairy', 'Dairy'])
})

test('L08 tablet lists preserve unfinished text and keep new items separate', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await createList(page, 'Groceries', ['Cheese', 'Crackers'])
  const input = page.getByLabel('Add an item', { exact: true })
  await input.fill('Juice')
  await tap(page, 'New list')
  await expect(input).toHaveValue('')
  await input.fill('Dentist')
  await input.press('Enter')
  await tap(page.getByRole('region', { name: 'My cards' }), 'Open Groceries')
  await expect(input).toHaveValue('Juice')
  await input.press('Enter')
  await expect(page.locator('.list-word span')).toHaveText(['Cheese', 'Crackers', 'Juice'])
  await noOverflow(page)
})
