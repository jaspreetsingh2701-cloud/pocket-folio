import type { Page } from '@playwright/test'
import { test, expect, tap, button } from './fixtures'
import {
  createVault,
  enterPassword,
  fillField,
  home,
  lock,
  reopen,
  password,
  addAttachment,
  settings,
} from './flows/vault'

test('V01 @critical @portable create selected cards, lock, reject wrong password and reopen', async ({
  page,
}) => {
  await createVault(page, 'Jaspreet', ['Finance', 'Vehicle', 'Home'])
  await expect(button(page, 'Open Finance')).toHaveCount(0)
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await reopen(page)
  await lock(page)
  await enterPassword(page, 'wrong password')
  await expect(page.getByRole('alert')).toContainText('Incorrect password')
  await expect(page.getByText('Northwind')).toHaveCount(0)
  await enterPassword(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Company Northwind')).toBeVisible()
})
test('V02 @critical recover with an enrolled passkey and an attachment', async ({ page }) => {
  const key = await createVault(page)
  await tap(page, 'Open ID')
  await fillField(page, 'Full name', 'Fictional Owner')
  await addAttachment(page, 'Full name')
  await reopen(page)
  await enrollDevice(page, true)
  await reopen(page)
  await lock(page)
  await tap(page, 'Unlock with device')
  await home(page)
  await lock(page)
  await tap(page, 'Forgot your password?')
  await tap(page, 'Back to unlock')
  await tap(page, 'Forgot your password?')
  const replacement = 'Replacement-Phrase-482!'
  await page.locator('#recovery-key').fill('invalid')
  await page.locator('#new-vault-password').fill(replacement)
  await tap(page, 'Recover and unlock')
  await expect(page.getByRole('alert')).toContainText('Recovery key is invalid')
  await page.locator('#recovery-key').fill(key)
  await tap(page, 'Recover and unlock')
  await lock(page)
  await expect(button(page, 'Unlock with device')).toHaveCount(0)
  await enterPassword(page)
  await expect(page.getByRole('alert')).toContainText('Incorrect password')
  await enterPassword(page, replacement)
  await tap(page, 'Open ID')
  await expect(page.getByText('Fictional Owner', { exact: true })).toBeVisible()
  await tap(page, 'Full name attachments, 1')
  await tap(page, 'Preview pocket-vault-192.png')
  await expect(page.getByRole('dialog').last().locator('img')).toBeVisible()
})
test('V03 @portable password and recovery confirmation, empty wallet', async ({ page }) => {
  await page.goto('/')
  const input = page.locator('#vault-password')
  await input.fill('short')
  await tap(page, 'Show password')
  await expect(input).toHaveAttribute('type', 'text')
  await tap(page, 'Hide password')
  await expect(input).toHaveAttribute('type', 'password')
  await enterPassword(page)
  const key = await page.locator('.vault-recovery-key').innerText()
  const confirm = page.locator('#recovery-confirm')
  await confirm.fill('invalid')
  await confirm.press('Enter')
  await expect(page.getByRole('alert')).toBeVisible()
  await confirm.fill(key)
  await confirm.press('Enter')
  await page.locator('#welcome-name').fill('Example')
  await page.locator('#welcome-name').press('Enter')
  for (const title of ['ID', 'Finance', 'Career', 'Vehicle', 'Home'])
    await tap(page, new RegExp('^' + title + '\\b'))
  await tap(page, 'Start with an empty wallet')
  await expect(button(page, 'Open ID')).toHaveCount(0)
  await expect(button(page, 'Add card')).toBeVisible()
})
async function enrollDevice(page: Page, hasPrf: boolean) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      ctap2Version: 'ctap2_1',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      hasPrf,
      automaticPresenceSimulation: true,
    },
  })
  await settings(page, 'Security')
  await page.getByRole('switch', { name: 'Device unlock' }).click()
  const dialog = page.getByRole('dialog')
  const input = dialog.locator('input[type=password]')
  await input.fill('incorrect password')
  await tap(dialog, 'Set up device unlock')
  await expect(dialog.getByRole('alert')).toContainText('Could not verify')
  await input.fill(password)
  await tap(dialog, 'Set up device unlock')
  if (hasPrf) await expect(dialog).toBeHidden()
  else await expect(dialog.getByRole('alert')).toContainText('PRF')
}
test('V03-prf unsupported device keeps password fallback', async ({ wallet }) => {
  await enrollDevice(wallet, false)
  await reopen(wallet)
  await lock(wallet)
  await expect(button(wallet, 'Unlock with device')).toHaveCount(0)
  await enterPassword(wallet)
  await home(wallet)
})
