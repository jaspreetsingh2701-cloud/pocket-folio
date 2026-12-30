import { expect, type Page } from '@playwright/test'
import { tap, button } from './controls'
export async function createList(page: Page, name: string, items: string[]) {
  await tap(page, 'Add card')
  await tap(page, 'Quick list')
  await tap(page, 'Rename list')
  await page.getByLabel('List name').fill(name)
  await tap(page, 'Save')
  const entry = page.getByLabel('Add an item', { exact: true })
  await entry.fill(items.join('\n'))
  await entry.press('Enter')
  await expect(entry).toHaveValue('')
  await expect(button(page, items[0]).first()).toBeVisible()
}
export async function related(page: Page, name: string, blank = false) {
  await tap(page, 'More actions')
  await tap(page.getByRole('dialog'), 'Add linked card')
  await page.getByLabel(/Linked card name|Company name/).fill(name)
  if (blank) await page.getByText('Start from scratch', { exact: true }).click()
  await tap(page.getByRole('dialog'), 'Add linked card')
  await expect(page.getByRole('dialog')).toBeHidden()
}
