import { type Page } from '@playwright/test'
import { test, expect, tap, button, noOverflow, back } from './fixtures'
import { related } from './flows/cards'
import { reopen, settings } from './flows/vault'

async function blankCard(page: Page) {
  await tap(page, 'Open Career')
  await related(page, 'My doctor', true)
  await tap(page, 'Add your first detail')
}

async function chooseLine(page: Page, index: number, kind: string) {
  await tap(page, new RegExp('^Save line ' + index + ' as,'))
  await page.getByRole('option', { name: kind, exact: true }).click()
}

test('F05 @portable quick save suggests a phone, accepts a correction and preserves privacy across reload', async ({
  wallet: page,
}) => {
  await blankCard(page)
  const entry = page.getByLabel('What do you want to save?')
  await expect(entry).toBeFocused()
  await expect(button(page, 'Save to My doctor')).toBeDisabled()
  await entry.fill('+1 202 555 0142')
  await expect(button(page, 'Phone')).toHaveAttribute('aria-pressed', 'true')
  await tap(page, 'Note')
  await tap(page, 'More options')
  await expect(page.getByRole('textbox', { name: 'Detail', exact: true })).toHaveValue(
    '+1 202 555 0142',
  )
  await back(page)
  await expect(entry).toHaveValue('+1 202 555 0142')
  await expect(button(page, 'Note')).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Hide this detail after saving').check()
  await tap(page, 'Save to My doctor')
  await expect(button(page, 'Reveal Note')).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(button(page, 'Reveal Note')).toHaveCount(0)
  await tap(page, /^My doctor/)
  await expect(page.getByText('+1 202 555 0142', { exact: true })).toHaveCount(0)
  await tap(page, 'Reveal Note')
  await expect(page.getByText('+1 202 555 0142', { exact: true })).toBeVisible()
})

test('F06 @portable paste several reviews each line and saves the whole batch only after correction', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await blankCard(page)
  await tap(page, 'Paste several')
  const entry = page.getByLabel('Paste your details')
  await entry.fill('Dr Maya Chen\n\n+1 202 555 0142\n42 Maple Street\nDesk A\nDesk A')
  for (const choice of ['1 as, Name', '2 as, Phone', '3 as, Address', '4 as, Note', '5 as, Note']) {
    await expect(button(page, 'Save line ' + choice)).toBeVisible()
  }
  await noOverflow(page)
  await chooseLine(page, 4, 'Email')
  await tap(page, 'Save 5 details')
  await expect(page.getByRole('alert')).toContainText('Line 4')
  await chooseLine(page, 4, 'Other')
  await page.getByLabel('Name for line 4').fill('Reception')
  await tap(page, 'Save 5 details')
  await expect(button(page, 'Manage Reception')).toBeVisible()
  await expect(page.getByText('Desk A', { exact: true })).toHaveCount(2)
  await expect(page.getByText('Dr Maya Chen', { exact: true })).toHaveCount(1)
  await reopen(page)
  await tap(page, 'Open Career')
  await tap(page, /^My doctor/)
  for (const label of ['Name', 'Phone', 'Address', 'Reception', 'Note'])
    await expect(button(page, 'Manage ' + label)).toBeVisible()
})

test('F07 desktop quick save preserves multiline text, search and other saved details', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await tap(page, 'Open Vehicle')
  await tap(page, 'Add detail')
  const entry = page.getByLabel('What do you want to save?')
  // Exercise the paste input path without replacing the developer's clipboard.
  await entry.evaluate((element: HTMLTextAreaElement) => {
    const data = 'Garage A\nLevel 4'
    element.setRangeText(data)
    element.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data }),
    )
  })
  await expect(button(page, 'Save 2 details')).toBeVisible()
  await tap(page, 'Quick save')
  await expect(entry).toHaveValue('Garage A\nLevel 4')
  await tap(page, 'Save to Vehicle')
  await tap(page, 'Add detail')
  await tap(page, 'Paste several')
  await page.getByLabel('Paste your details').fill('Gate B\nGarage C')
  await tap(page, 'Save 2 details')
  await expect(button(page, 'Manage Note 3')).toBeVisible()
  await reopen(page)
  await page.getByLabel('Search cards and files').fill('Garage C')
  await tap(page, 'Open Vehicle')
  await expect(page.getByText('Garage A Level 4', { exact: true })).toBeVisible()
  await expect(page.getByText('Garage C', { exact: true })).toBeVisible()
  await tap(page, 'Add detail')
  await entry.fill('discard me')
  await tap(page, 'Go back')
  await expect(page.getByText('discard me')).toHaveCount(0)
})

test('F08 tablet scrolls to the first error and saves a private batch in dark mode', async ({
  wallet: page,
}) => {
  await settings(page, 'Personalization')
  await tap(page, 'dark')
  await reopen(page)
  await page.setViewportSize({ width: 820, height: 680 })
  await tap(page, 'Open Vehicle')
  await tap(page, 'Add detail')
  await tap(page, 'Paste several')
  const lines = Array.from({ length: 14 }, (_, i) => 'Stop ' + (i + 1))
  lines.push('https://example.org/' + 'x'.repeat(120))
  await page.getByLabel('Paste your details').fill(lines.join('\n'))
  await chooseLine(page, 1, 'Email')
  await page.getByLabel('Hide these details after saving').check()
  await noOverflow(page)
  await tap(page, 'Save 15 details')
  await expect(page.getByRole('alert')).toBeInViewport()
  await expect(page.getByRole('alert')).toContainText('Line 1')
  await chooseLine(page, 1, 'Note')
  await tap(page, 'Save 15 details')
  await expect(button(page, 'Reveal Note 14')).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Vehicle')
  await expect(page.getByText(lines[14], { exact: true })).toHaveCount(0)
  await tap(page, 'Reveal Website')
  await expect(page.getByText(lines[14], { exact: true })).toBeVisible()
  await noOverflow(page)
})
