import { readFile } from 'node:fs/promises'
import { test, tap, expect, button, back } from './fixtures'
import { reopen } from './flows/vault'

test('A01 @portable create, reschedule across midnight, dismiss and confirm delete', async ({
  wallet: page,
}) => {
  await tap(page, 'Schedule')
  await tap(page, 'Add event')
  await page.getByPlaceholder('e.g. Check-up').fill('Dentist')
  const time = page.locator('input[type=datetime-local]')
  await time.fill('2035-12-23T23:50')
  await tap(page, 'Save event')
  await tap(page, 'Edit Dentist')
  await time.fill('2035-12-24T00:10')
  await tap(page, 'Save event')
  await reopen(page)
  await tap(page, 'Schedule')
  await tap(page, 'Edit Dentist')
  await expect(time).toHaveValue('2035-12-24T00:10')
  await back(page)
  await tap(page, 'Delete Dentist')
  await tap(page, 'Cancel')
  await tap(page, 'Delete Dentist')
  await tap(page, 'Delete')
  await expect(page.getByText('Nothing scheduled')).toBeVisible()
  await reopen(page)
  await tap(page, 'Schedule')
  await expect(button(page, 'Edit Dentist')).toHaveCount(0)
})
test('A02 A03 linked event, overlap, Maps validation, calendar drafts and alarm file', async ({
  wallet: page,
}) => {
  await tap(page, 'Open ID')
  await tap(page, 'More actions')
  await tap(page, 'Schedule')
  await page.getByPlaceholder('e.g. Check-up').fill('Doctor visit')
  await page.getByPlaceholder('Place, address or Maps link').fill('Clinic')
  await tap(page, 'Change location')
  const picker = page.getByRole('dialog', { name: 'Choose location' })
  await expect(picker.getByRole('link')).toHaveAttribute('href', /query=Clinic$/)
  await expect(picker.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer')
  const address = picker.getByPlaceholder('Paste Maps link or type address')
  await address.fill('https://example.org/untrusted')
  await expect(button(page, 'Use this location')).toBeDisabled()
  const url = 'https://maps.app.goo.gl/Testabc'
  await address.fill(url)
  await tap(page, 'Use this location')
  await tap(page, 'Save event')
  await expect(page.locator('article a').first()).toHaveAttribute('href', url)
  await tap(page, 'Add to calendar')
  for (const name of ['Google Calendar', 'Outlook Calendar']) {
    const link = page.getByRole('link', { name })
    await expect(link).toHaveAttribute('href', /Testabc/)
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  }
  const download = page.waitForEvent('download')
  await tap(page, 'Download .ics')
  const calendar = await readFile(await (await download).path(), 'utf8')
  for (const part of ['SUMMARY:Doctor visit', 'BEGIN:VALARM', 'Testabc'])
    expect(calendar).toContain(part)
  await tap(page, 'Add event')
  await expect(page.getByText(/Overlaps/)).toBeVisible()
  await back(page)
  await tap(page, 'Open ID')
  await expect(button(page, 'Manage Full name')).toBeVisible()
})

test('A03 standalone reminder keeps the chosen alert and omits appointment duration', async ({
  wallet: page,
}) => {
  await tap(page, 'Schedule')
  await tap(page, 'Add event')
  await tap(page, /^Type,/)
  await page.getByRole('option', { name: 'Reminder', exact: true }).click()
  await expect(button(page, /^Duration,/)).toHaveCount(0)
  await page.getByPlaceholder('e.g. Check-up').fill('Policy renewal')
  await tap(page, /^Reminder time,/)
  await page.getByRole('option', { name: '1 day before', exact: true }).click()
  await tap(page, 'Save event')
  await reopen(page)
  await tap(page, 'Schedule')
  await tap(page, 'Edit Policy renewal')
  await expect(button(page, 'Reminder time, 1 day before')).toBeVisible()
  await expect(button(page, 'Type, Reminder')).toBeVisible()
})
