import { test, tap, expect, button, back } from './fixtures'
import { addAttachment, reopen, fillField, lock, enterPassword } from './flows/vault'

test('D01 @critical private image preview, zoom, removal, recent files and lock cleanup', async ({
  wallet: page,
}) => {
  await tap(page, 'Open ID')
  await addAttachment(page, 'Full name')
  await tap(page, 'Preview pocket-vault-192.png')
  const image = page.getByRole('img', { name: 'pocket-vault-192.png' })
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(192)
  await tap(page, 'Zoom in')
  await expect(button(page, 'Zoom out')).toBeEnabled()
  await tap(page, 'Zoom out')
  await tap(page, 'Remove attachment')
  await tap(page, 'Cancel')
  await expect(image).toBeVisible()
  await back(page)
  await expect(button(page, 'Preview pocket-vault-192.png')).toBeVisible()
  await back(page)
  await expect(button(page, 'View attachments, 1')).toBeVisible()
  await back(page)
  await tap(page, 'Search')
  await expect(button(page, /pocket-vault-192/).first()).toBeVisible()
  await back(page)
  await lock(page)
  await enterPassword(page)
  await tap(page, 'Search')
  await expect(page.getByText('Recently viewed files')).toHaveCount(0)
  await tap(page, 'Open ID')
  await tap(page, 'View attachments, 1')
  await tap(page, 'Preview pocket-vault-192.png')
  await tap(page, 'Remove attachment')
  await tap(page, 'Delete')
  await reopen(page)
  await tap(page, 'Open ID')
  await expect(button(page, 'View attachments, 1')).toHaveCount(0)
})
test('D02 invalid attachment rejected, generated PDF renders next to image', async ({
  wallet: page,
}) => {
  await tap(page, 'Open ID')
  await addAttachment(page, 'Full name')
  const chooser = page.locator('input[accept="application/pdf,image/*"]')
  await chooser.setInputFiles({
    name: 'invalid.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('test'),
  })
  await expect(page.getByRole('alert')).toContainText(/PDF|image/)
  await chooser.setInputFiles({
    name: 'oversized.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
  })
  await expect(page.getByRole('alert')).toContainText('20 MB')
  const source = await page.context().newPage()
  await source.setContent('<h1>Sample policy document</h1>')
  const buffer = await source.pdf()
  await source.close()
  await chooser.setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer })
  await tap(page, 'Preview sample.pdf')
  const canvas = page.locator('canvas[aria-label="PDF page 1"]')
  await expect(canvas).toBeVisible()
  await expect
    .poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.height))
    .toBeGreaterThan(150)
  await tap(page, 'Previous file')
  await expect(page.getByRole('img', { name: 'pocket-vault-192.png' })).toBeVisible()
})
test('D03 real local OCR, mandatory review and correction before save', async ({
  wallet: page,
}) => {
  const source = await page.context().newPage()
  await source.setContent(
    '<div style="padding:32px;background:white;color:black;font:52px Arial">EXAMPLE POLICY 2345</div>',
  )
  const buffer = await source.locator('div').screenshot()
  await source.close()
  await tap(page, 'Add card')
  await tap(page, 'Scan a document')
  await page
    .getByLabel('Choose photo')
    .setInputFiles({ name: 'policy.png', mimeType: 'image/png', buffer })
  const text = page.getByLabel('Extracted text')
  await expect(text).toHaveValue(/POLICY/i, { timeout: 30000 })
  const confirm = button(page, 'Check duplicates & save')
  await expect(confirm).toBeDisabled()
  await page.getByLabel('Detail name').fill('Policy reference')
  await text.fill('Corrected value')
  await page.getByRole('checkbox', { name: 'I checked the details' }).check()
  await confirm.click()
  await expect(button(page, 'Manage Policy reference')).toBeVisible()
})
test('D04 @portable selective PDF preview excludes unselected answers and private details', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await fillField(page, 'Job title', 'Excluded role')
  await fillField(page, 'Employee ID', 'Private4589')
  await tap(page, 'More actions')
  await tap(page, 'Save as PDF')
  await page.getByRole('checkbox', { name: /Company/ }).check()
  await tap(page, 'Preview PDF (1)')
  const preview = page.getByRole('dialog', { name: 'PDF preview' })
  await expect(preview).toContainText('Northwind')
  await expect(preview).not.toContainText(/Excluded role|Private4589|Employee ID|Job title/)
})
