import type { Page } from '@playwright/test'
import { test, expect, button, tap } from './fixtures'
import {
  createVault,
  enterPassword,
  fillField,
  lock,
  password,
  reopen,
  settings,
} from './flows/vault'

async function openSecondTab(first: Page) {
  const second = await first.context().newPage()
  await second.goto('/')
  await enterPassword(second)
  await tap(second, 'Open Career')
  await saved(second)
  return second
}

async function saved(page: Page) {
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
}

test('S05 @critical a stale tab cannot overwrite another edit and can export its own copy', async ({
  wallet: first,
}) => {
  const second = await openSecondTab(first)
  await tap(first, 'Open Career')
  await fillField(first, 'Company', 'Example Works')
  await saved(first)
  await expect(button(second, 'Vault updated · Review')).toBeVisible()
  await fillField(second, 'Employee ID', 'Example123')
  const conflict = second.getByRole('dialog', { name: 'Changes in another tab' })
  await expect(conflict).toBeVisible()
  await expect(second.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'error')
  const download = second.waitForEvent('download')
  await tap(second, 'Save encrypted copy')
  const copy = await download
  await tap(second, 'Load latest')
  await tap(second, 'Keep editing')
  await expect(conflict).toBeVisible()
  await tap(second, 'Load latest')
  await tap(second, 'Discard and reload')
  await enterPassword(second)
  await tap(second, 'Open Career')
  await expect(button(second, 'Company Example Works')).toBeVisible()
  await expect(button(second, 'Employee ID Tap to fill')).toBeVisible()
  const fresh = await first.context().browser()!.newPage()
  try {
    await fresh.goto('/')
    await tap(fresh, 'Restore a backup')
    await fresh.locator('input[type=file]').setInputFiles(await copy.path())
    await fresh.locator('#backup-password').fill(password)
    await tap(fresh, 'Verify backup')
    await tap(fresh, 'Restore this backup')
    await tap(fresh, 'Open Career')
    await tap(fresh, 'Reveal Employee ID')
    await expect(fresh.getByText('Example123', { exact: true })).toBeVisible()
  } finally {
    await fresh.close()
  }
})

test('S06 @critical missed notifications and a lock cannot promote a stale draft', async ({
  wallet: first,
  context,
}) => {
  await context.addInitScript(() => {
    Reflect.deleteProperty(window, 'BroadcastChannel')
  })
  const second = await openSecondTab(first)
  await tap(first, 'Open Career')
  await fillField(first, 'Company', 'Keep this edit')
  await saved(first)
  await fillField(second, 'Employee ID', 'Pending456')
  await tap(second, 'Review my edits')
  await second.goBack()
  await lock(second)
  await enterPassword(second)
  await expect(second.getByRole('dialog', { name: 'Changes in another tab' })).toBeVisible()
  await tap(second, 'Review my edits')
  await tap(second, 'Open Career')
  await tap(second, 'Reveal Employee ID')
  await expect(second.getByText('Pending456', { exact: true })).toBeVisible()
  await reopen(first)
  await tap(first, 'Open Career')
  await expect(button(first, 'Company Keep this edit')).toBeVisible()
})

test('S07 @critical offline PWA can reload a newer revision without writing on unlock', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  await page.reload()
  await enterPassword(page)
  const second = await openSecondTab(page)
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Offline Works')
  await saved(page)
  await tap(second, 'Vault updated · Review')
  await tap(second, 'Load latest')
  await enterPassword(second)
  await tap(second, 'Open Career')
  await expect(button(second, 'Company Offline Works')).toBeVisible()
  await expect(button(page, 'Vault updated · Review')).toHaveCount(0)
})

test('S08 @critical password recovery locks a conflicting tab and preserves its draft', async ({
  page,
}) => {
  const key = await createVault(page)
  const second = await openSecondTab(page)
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Keep company')
  await saved(page)
  await fillField(second, 'Employee ID', 'Stale123')
  await expect(second.getByRole('dialog', { name: 'Changes in another tab' })).toBeVisible()
  await page.goBack()
  await lock(page)
  await tap(page, 'Forgot your password?')
  await page.locator('#recovery-key').fill(key)
  const updated = 'New synthetic passphrase'
  await page.locator('#new-vault-password').fill(updated)
  await tap(page, 'Recover and unlock')
  await expect(button(second, 'Unlock vault')).toBeVisible()
  await enterPassword(second)
  await expect(second.getByText(/Incorrect password/)).toBeVisible()
  await enterPassword(second, updated)
  await tap(second, 'Review my edits')
  await tap(second, 'Open Career')
  await tap(second, 'Reveal Employee ID')
  await expect(second.getByText('Stale123', { exact: true })).toBeVisible()
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Keep company')).toBeVisible()
})
