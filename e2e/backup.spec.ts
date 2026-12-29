import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { test, expect, button, tap } from './fixtures'
import {
  addAttachment,
  chooseCards,
  createVault,
  enterPassword,
  fillField,
  home,
  password,
  reopen,
  settings,
} from './flows/vault'
import { createList, related } from './flows/cards'

async function download(page: Page) {
  const file = page.waitForEvent('download')
  await tap(page, 'Save to device')
  return readFile(await (await file).path())
}
async function selectBackup(page: Page, buffer: Buffer) {
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'archive.pfolio', mimeType: 'application/octet-stream', buffer })
}
const verify = 'Verify backup'
const restore = 'Restore this backup'
test('B01 I01 @critical restore two profiles with list, private field, related card and file in a fresh browser context', async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000)
  const key = await createVault(page, 'First profile')
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Paperworks')
  await fillField(page, 'Employee ID', 'Fictional1234')
  await related(page, 'Previous role')
  await fillField(page, 'Company', 'Sunrise')
  await addAttachment(page, 'Company')
  await reopen(page)
  await settings(page, 'Profiles')
  await tap(page, 'Add profile')
  await chooseCards(page, 'Second profile')
  await createList(page, 'Groceries', ['Apricots', 'Pears'])
  await page.getByRole('checkbox', { name: 'Check Pears' }).check()
  await reopen(page)
  await tap(page, 'Search')
  await tap(page, 'Open Groceries')
  await expect(page.getByRole('checkbox', { name: 'Check Pears' })).toBeChecked()
  await reopen(page)
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const bytes = await download(page)
  for (const value of ['Paperworks', 'Fictional1234', 'Previous role', 'Apricots'])
    expect(bytes.includes(value)).toBe(false)
  const destination = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  try {
    const other = await destination.newPage()
    await createVault(other, 'Destination')
    await settings(other, 'Data')
    // A committed replacement must retire the old session in every open tab.
    const stale = await destination.newPage()
    await stale.goto('/')
    await stale.locator('#vault-password').fill(password)
    await tap(stale, 'Unlock vault')
    await tap(stale, 'Open Career')
    await expect(stale.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
    await selectBackup(other, bytes)
    await tap(other, 'Recovery key')
    await other.locator('#backup-recovery-key').fill(key)
    await tap(other, verify)
    await expect(other.getByText('Backup verified')).toBeVisible()
    await other.getByLabel('New vault password', { exact: true }).fill('Recovered vault password')
    await other.getByLabel('Confirm new password', { exact: true }).fill('invalid')
    await expect(button(other, restore)).toBeDisabled()
    await other.getByLabel('Confirm new password', { exact: true }).fill('Recovered vault password')
    await tap(other, restore)
    await tap(other, 'Replace vault')
    await home(other)
    await expect(button(stale, 'Unlock vault')).toBeVisible()
    await expect(stale.getByText('Company', { exact: true })).toHaveCount(0)
    const sessionCount = () =>
      Object.keys(sessionStorage).filter((name) => name.startsWith('pocket-folio-session:')).length
    expect(await stale.evaluate(sessionCount)).toBe(0)
    expect(await other.evaluate(sessionCount)).toBe(0)
    await stale.close()
    await reopen(other, 'Recovered vault password')
    await tap(other, 'Search')
    await tap(other, 'Open Groceries')
    await expect(other.locator('.list-word span')).toHaveText(['Apricots', 'Pears'])
    await expect(other.getByRole('checkbox', { name: 'Check Pears' })).toBeChecked()
    await reopen(other, 'Recovered vault password')
    await settings(other, 'Profiles')
    await tap(other, 'First profile')
    await tap(other, 'Open Career')
    await expect(button(other, 'Company Paperworks')).toBeVisible()
    await expect(other.getByText('Fictional1234', { exact: true })).toHaveCount(0)
    await tap(other, 'Reveal Employee ID')
    await expect(other.getByText('Fictional1234', { exact: true })).toBeVisible()
    await tap(other, 'Hide Employee ID')
    await other.getByText('Previous role', { exact: true }).first().click()
    await expect(button(other, 'Company Sunrise')).toBeVisible()
    await tap(other, 'Company attachments, 1')
    await tap(other, 'Preview pocket-vault-192.png')
    const saved = other.waitForEvent('download')
    await other.getByRole('link', { name: 'Download' }).click()
    const attachment = await readFile(await (await saved).path())
    expect(attachment.equals(await readFile('public/pocket-vault-192.png'))).toBe(true)
  } finally {
    await destination.close()
  }
})
test('B02 B03 @critical unsupported, wrong password, cancel and damaged backup leave the active vault intact', async ({
  wallet: page,
}) => {
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const backup = await download(page)
  await reopen(page)
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Saved after export')
  await reopen(page)
  await settings(page, 'Data')
  for (const bad of [
    Buffer.from('{'),
    Buffer.from(JSON.stringify({ ...JSON.parse(backup.toString()), formatVersion: 999 })),
  ]) {
    await selectBackup(page, bad)
    await expect(page.getByText(/not a supported Pocket Vault backup/)).toBeVisible()
  }
  await selectBackup(page, backup)
  await page.locator('#backup-password').fill('bad password')
  await tap(page, verify)
  await expect(page.getByText(/current vault was not replaced/)).toBeVisible()
  await page.locator('#backup-password').fill(password)
  await tap(page, verify)
  await tap(page, restore)
  await tap(page, 'Cancel')
  const damaged = JSON.parse(backup.toString())
  damaged.records[0].ciphertext = damaged.records[0].ciphertext.slice(4)
  await selectBackup(page, Buffer.from(JSON.stringify(damaged)))
  await page.locator('#backup-password').fill(password)
  await tap(page, verify)
  await expect(button(page, 'Replace vault')).toHaveCount(0)
  await expect(page.getByText(/current vault was not replaced/)).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Saved after export')).toBeVisible()
})
test('B05 @critical same-vault restore locks the second tab and preserves the importing tab', async ({
  wallet: page,
  context,
}) => {
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const archive = await download(page)
  await reopen(page)
  const second = await context.newPage()
  await second.goto('/')
  await second.locator('#vault-password').fill(password)
  await tap(second, 'Unlock vault')
  await home(second)
  await settings(page, 'Data')
  await selectBackup(page, archive)
  await page.locator('#backup-password').fill(password)
  await tap(page, verify)
  await tap(page, restore)
  await tap(page, 'Replace vault')
  await home(page)
  await expect(button(second, 'Unlock vault')).toBeVisible()
  await second.reload()
  await expect(button(second, 'Unlock vault')).toBeVisible()
  await reopen(page)
})

test('B04 share cancellation, denial and same encrypted download fallback', async ({
  wallet: page,
}) => {
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const contents: string[] = []
  await page.exposeFunction('observeShare', (text: string) => contents.push(text))
  await page.evaluate(() => {
    let calls = 0
    Object.defineProperties(navigator, {
      canShare: { value: () => calls < 2 },
      share: {
        value: async ({ files }: ShareData) => {
          await (
            window as Window & typeof globalThis & { observeShare: (text: string) => Promise<void> }
          ).observeShare(await files![0].text())
          throw new DOMException('Skipped', calls++ === 0 ? 'AbortError' : 'NotAllowedError')
        },
      },
    })
  })
  for (const message of [
    /Sharing cancelled/,
    /Couldn’t share this backup/,
    /This device can’t share/,
  ]) {
    await tap(page, 'Share with another app')
    await expect(page.getByText(message)).toBeVisible()
  }
  const saved = await download(page)
  expect(contents.length).toBe(2)
  expect(contents.every((text) => text === saved.toString())).toBe(true)
})

test('B06 @critical offline PWA verifies without replacement and restores with a new password', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  const key = await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  await page.reload()
  await enterPassword(page)
  await home(page)
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const bytes = await download(page)
  await selectBackup(page, bytes)
  await page.locator('#backup-password').fill(password)
  await tap(page, verify)
  await expect(page.getByText('Backup verified')).toBeVisible()
  await tap(page, 'Done')
  await selectBackup(page, bytes)
  await tap(page, 'Recovery key')
  await page.locator('#backup-recovery-key').fill(key)
  await tap(page, verify)
  const next = 'Offline recovery passphrase'
  await page.getByLabel('New vault password', { exact: true }).fill(next)
  await page.getByLabel('Confirm new password', { exact: true }).fill(next)
  await tap(page, restore)
  await tap(page, 'Replace vault')
  await home(page)
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
  await page.reload()
  await enterPassword(page, next)
  await home(page)
})

test('B07 @critical recover on first launch without creating a temporary vault', async ({
  wallet: page,
  browser,
}) => {
  await settings(page, 'Data')
  await tap(page, 'Create backup')
  const backup = await download(page)
  const fresh = await browser.newPage({ viewport: { width: 320, height: 640 } })
  try {
    await fresh.goto('/')
    await tap(fresh, 'Restore a backup')
    await selectBackup(fresh, backup)
    await fresh.locator('#backup-password').fill(password)
    await tap(fresh, verify)
    await expect(fresh.getByText('Backup verified')).toBeVisible()
    expect(await fresh.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    )
    await tap(fresh, restore)
    await home(fresh)
    await reopen(fresh)
    await tap(fresh, 'Open Career')
  } finally {
    await fresh.close()
  }
})
