import { test, expect, tap, button, back, dragByTouch } from './fixtures'
import { related } from './flows/cards'
import { fillField, reopen, settings } from './flows/vault'

test('C01 @portable custom card, rename, duplicate and open the independent copy', async ({
  wallet: page,
}) => {
  await tap(page, 'Add card')
  await tap(page, 'Custom card')
  const title = page.getByPlaceholder('e.g. Travel')
  await title.fill('Trip')
  await tap(page, 'Create card')
  await tap(page, 'More actions')
  await tap(page, 'Edit card')
  await title.fill('Holiday')
  await tap(page, 'Save changes')
  await reopen(page)
  await tap(page, /All cards|more card/)
  await tap(page, 'Holiday options')
  await tap(page, 'Duplicate')
  await tap(page, 'View card')
  await expect(
    page.getByText('Holiday copy', { exact: true }).filter({ visible: true }),
  ).toBeVisible()
  await reopen(page)
  await tap(page, 'Search')
  await expect(button(page, 'Open Holiday')).toBeVisible()
  await expect(button(page, 'Open Holiday copy')).toBeVisible()
  await reopen(page)
  await tap(page, /more cards/)
  await tap(page, 'Holiday copy options')
  await tap(page, 'Archive')
  await tap(page, 'Archive')
  await expect(page.getByText('Archived cards')).toBeVisible()
  await tap(page, 'Restore')
  await expect(page.getByText('Archived cards')).toHaveCount(0)
})
test('C02 F04 create education templates from All cards', async ({ wallet: page }) => {
  for (const name of ['School', 'College']) {
    await tap(page, /All cards|more card/)
    await tap(page, 'Add card')
    await tap(page, 'Use a template')
    await page.getByLabel('Find a template').fill(name)
    await tap(page, new RegExp('^' + name + '\\b'))
    await tap(page, 'Create card')
    for (const field of ['Start date', 'End date', 'Course type', 'Percentage', 'Major'])
      await expect(button(page, 'Manage ' + field)).toBeVisible()
    await reopen(page)
  }
})
test('C03 create from template or blank, aggregate, favourite and restore a related card', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Atlas')
  await tap(page, 'Manage Company')
  await tap(page, 'Add to favourites')
  await related(page, 'First job')
  await expect(page.getByText('Atlas', { exact: true })).toHaveCount(0)
  await fillField(page, 'Company', 'Sunshine')
  await tap(page, 'View card and related details')
  for (const value of ['Atlas', 'Sunshine'])
    await expect(page.getByText(value, { exact: true })).toBeVisible()
  await tap(page, 'Favourites')
  await expect(page.getByText('Sunshine', { exact: true })).toHaveCount(0)
  await tap(page, 'Show all details')
  await back(page)
  await tap(page, 'More actions')
  await tap(page, 'Rename related card')
  await page.getByLabel('Related card name').fill('Earlier role')
  await tap(page, 'Save changes')
  await tap(page, 'More actions')
  await tap(page, 'Delete related card')
  await tap(page, 'Move to recycle bin')
  await reopen(page)
  await settings(page, 'Data')
  await tap(page, 'Recycle bin')
  await tap(page, 'Restore')
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(page.getByText('Earlier role', { exact: true }).first()).toBeVisible()
  await related(page, 'Projects', true)
  await expect(button(page, 'Add your first detail')).toBeVisible()
})
test('C04 limit three pins, cancel replacement, replace one and persist', async ({
  wallet: page,
}) => {
  await tap(page, 'All cards')
  for (const name of ['ID', 'Finance', 'Career']) {
    const pin = button(page, 'Pin ' + name)
    if (await pin.count()) await pin.click()
    await expect(button(page, 'Unpin ' + name)).toBeVisible()
  }
  await tap(page, 'Pin Vehicle')
  await tap(page, 'Keep current pins')
  await expect(button(page, /^Unpin /)).toHaveCount(3)
  await tap(page, 'Pin Vehicle')
  await tap(page.getByRole('dialog'), 'Finance')
  await reopen(page)
  await tap(page, 'All cards')
  await expect(button(page, 'Unpin Vehicle')).toBeVisible()
  await expect(button(page, 'Pin Finance')).toBeVisible()
  await expect(button(page, /^Unpin /)).toHaveCount(3)
})
test('C05 drag overlay, reorder and keyboard moves survive reload', async ({ wallet: page }) => {
  await tap(page, 'All cards')
  await tap(page, 'Reorder')
  const first = button(page, 'Move ID')
  const second = button(page, 'Move Finance')
  const from = await first.boundingBox()
  const to = await second.boundingBox()
  const x = from!.x + from!.width / 2
  await page.mouse.move(x, from!.y + from!.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, to!.y + to!.height / 2, { steps: 12 })
  await expect(page.locator('.sort-row.lifted')).toContainText('ID')
  await expect.poll(async () => (await second.boundingBox())!.y).toBeLessThan(to!.y - 10)
  await page.mouse.up()
  await expect(page.locator('.sort-row.lifted')).toBeHidden()
  await expect(button(page, 'Move Finance up')).toBeDisabled()
  await tap(page, 'Done')
  await expect(page.getByText('Card order updated')).toBeVisible()
  await reopen(page)
  await tap(page, 'All cards')
  await tap(page, 'Reorder')
  await expect(button(page, 'Move Finance up')).toBeDisabled()
  await button(page, 'Move ID up').press('Enter')
  await expect(button(page, 'Move ID up')).toBeDisabled()
  await tap(page, 'Done')
  await expect(page.getByText('Card order updated')).toBeVisible()
  await reopen(page)
  await tap(page, 'All cards')
  await tap(page, 'Reorder')
  await expect(button(page, 'Move ID up')).toBeDisabled()
})

test('C05-touch dragging by touch changes the saved order in All cards', async ({
  wallet: page,
}) => {
  await tap(page, 'All cards')
  await tap(page, 'Reorder')
  await dragByTouch(
    page,
    button(page, 'Move ID'),
    button(page, 'Move Finance'),
    page.locator('.sort-row.lifted'),
  )
  await expect(button(page, 'Move Finance up')).toBeDisabled()
  await tap(page, 'Done')
  await reopen(page)
  await tap(page, 'All cards')
  await tap(page, 'Reorder')
  await expect(button(page, 'Move Finance up')).toBeDisabled()
})
