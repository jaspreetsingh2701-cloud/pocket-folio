import { expect, type Page } from '@playwright/test'
import { button, tap } from './controls'

export const password = 'Sample-Vault-Only-291!'
export async function enterPassword(page: Page, value = password) {
  const input = page.locator('#vault-password')
  await input.fill(value)
  await input.press('Enter')
}
export async function beginSetup(page: Page, url = '/') {
  await page.goto(url)
  await enterPassword(page)
  const key = await page.locator('.vault-recovery-key').innerText()
  const confirm = page.locator('#recovery-confirm')
  await confirm.fill(key)
  await confirm.press('Enter')
  return key
}
export async function chooseCards(page: Page, name: string, omit: string[] = []) {
  const input = page.locator('#welcome-name')
  await input.fill(name)
  await input.press('Enter')
  for (const title of omit) await tap(page, new RegExp('^' + title + '\\b'))
  await tap(page, omit.length === 5 ? 'Start with an empty wallet' : 'Create my wallet')
  await home(page)
}
export async function createVault(page: Page, name = 'Jaspreet', omit: string[] = [], url = '/') {
  const key = await beginSetup(page, url)
  await chooseCards(page, name, omit)
  return key
}
export async function home(page: Page) {
  await expect(button(page, 'Settings')).toBeVisible()
}
export async function reopen(page: Page, currentPassword = password) {
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
  await page.reload()
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await enterPassword(page, currentPassword)
  await home(page)
}
export async function settings(page: Page, section: string) {
  await tap(page, 'Settings')
  await tap(
    page,
    ['Profiles', 'Document expiry'].includes(section) ? new RegExp('^' + section + '\\b') : section,
  )
}
export async function lock(page: Page) {
  await settings(page, 'Lock vault')
  await expect(button(page, 'Unlock vault')).toBeVisible()
}
export async function fillField(page: Page, label: string, value: string) {
  await tap(page, label + ' Tap to fill')
  await page.getByLabel(label, { exact: true }).fill(value)
  await tap(page, 'Save ' + label)
  await expect(page.getByLabel(label, { exact: true })).not.toBeVisible()
}
export async function addAttachment(
  page: Page,
  label: string,
  file = 'public/pocket-vault-192.png',
) {
  await tap(page, 'Manage ' + label)
  await tap(page, 'Attachments')
  await page.locator('input[accept="application/pdf,image/*"]').setInputFiles(file)
  await expect(button(page, 'Preview ' + file.split('/').pop())).toBeVisible()
}
