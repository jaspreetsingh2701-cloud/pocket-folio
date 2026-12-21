import { expect, type Page, type Locator } from '@playwright/test'
export function button(parent: Page | Locator, name: string | RegExp) {
  return parent.getByRole('button', { name, exact: typeof name === 'string' })
}
export async function tap(parent: Page | Locator, name: string | RegExp) {
  await button(parent, name).click()
}
export async function back(page: Page) {
  await page.evaluate(() => history.back())
}
export async function noOverflow(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
    .toBeLessThanOrEqual(1)
}
