import type { Page } from '@playwright/test'
import { test, expect, tap, button } from './fixtures'
import { createVault, enterPassword, fillField, reopen, settings, password } from './flows/vault'

async function storage(page: Page, usage: number, quota = 30_000_000) {
  await page.evaluate(
    ({ usage, quota }) => {
      Object.defineProperty(navigator.storage, 'estimate', {
        configurable: true,
        value: async () => ({ usage, quota }),
      })
    },
    { usage, quota },
  )
}

for (const [issue, usage] of [
  ['Storage limit reached', 10_000_000],
  ['Device storage full', 30_000_000],
] as const) {
  test('S01 @critical draft and retry after ' + issue, async ({ wallet: page }) => {
    await tap(page, 'Open Career')
    await storage(page, usage)
    const company = 'Example office '.repeat(7).trim()
    await fillField(page, 'Company', company)
    await expect(page.getByText(issue, { exact: true })).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Changes are unsaved')
    await storage(page, 500_000)
    await tap(page, 'Retry save')
    await expect(button(page, 'Retry save')).toBeHidden()
    await reopen(page)
    await tap(page, 'Open Career')
    await expect(button(page, 'Company ' + company)).toHaveCount(1)
  })
}
test('S02 storage slider protects usage, defaults to a third and caps at half', async ({
  wallet: page,
}) => {
  await storage(page, 2_000_000)
  await settings(page, 'Storage')
  const slider = page.getByRole('slider', { name: 'App storage limit' })
  await expect(slider).toHaveValue('10000000')
  await slider.press('End')
  await expect(slider).toHaveValue('15000000')
  await slider.press('Home')
  await expect(slider).toHaveValue('2000000')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue('2300000')
})
test('S03 V06 reset appearance preserves records, erasure requires password and RESET and closes stale tabs', async ({
  wallet: page,
  context,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Paperworks')
  await reopen(page)
  await settings(page, 'Data')
  await tap(page, 'Reset app data')
  await tap(page, 'Reset appearance only')
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Paperworks')).toBeVisible()
  await reopen(page)
  const second = await context.newPage()
  await second.goto('/')
  await second.locator('#vault-password').fill(password)
  await tap(second, 'Unlock vault')
  await tap(second, 'Open Career')
  await expect(button(second, 'Company Paperworks')).toBeVisible()
  await settings(page, 'Data')
  await tap(page, 'Reset app data')
  await tap(page, 'Erase all profiles on this device')
  const dialog = page.getByRole('dialog')
  const erase = button(dialog, 'Erase all profiles')
  await expect(erase).toBeDisabled()
  await dialog.getByLabel('Type RESET to confirm').fill('RESET')
  const input = dialog.locator('input[name=password]')
  await input.fill('incorrect password')
  await erase.click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await input.fill(password)
  await erase.click()
  await expect(second.locator('#vault-password')).toBeVisible()
  await expect(button(second, 'Company Paperworks')).toHaveCount(0)
  await expect(page.locator('#vault-password')).toBeVisible()
  await expect(button(page, 'Forgot your password?')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('#vault-password')).toBeVisible()
  await expect(button(page, 'Unlock vault')).toHaveCount(0)
})
test('S02-unavailable @portable saving still works without quota estimates', async ({
  wallet: page,
}) => {
  await page.evaluate(() => {
    if (navigator.storage) {
      Object.defineProperty(navigator.storage, 'estimate', {
        value: async () => {
          throw new Error('Unavailable')
        },
      })
    }
  })
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Northwind')).toBeVisible()
})

test('S04 @critical a full device still locks and unsaved edits survive password retry', async ({
  page,
}) => {
  await page.clock.install()
  await createVault(page)
  await tap(page, 'Open Career')
  await storage(page, 30_000_000)
  await fillField(page, 'Company', 'Unsaved draft company')
  await expect(button(page, 'Retry save')).toBeVisible()
  await page.clock.fastForward(301_000)
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByText(/Unlock to retry/)).toBeVisible()
  await expect(page.getByText('Unsaved draft company')).toHaveCount(0)
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    'Unsaved draft company',
  )
  await enterPassword(page, 'wrong password')
  await expect(page.getByText(/Incorrect password/)).toBeVisible()
  await enterPassword(page)
  await expect(button(page, 'Retry save')).toBeVisible()
  await storage(page, 500_000)
  await tap(page, 'Retry save')
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Unsaved draft company')).toBeVisible()
})
