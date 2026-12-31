import { createList } from './flows/cards'
import { test, expect, tap, button, noOverflow } from './fixtures'
import { settings, reopen, fillField } from './flows/vault'

test('U01 wallet, career and action menu', async ({ wallet: page }) => {
  await expect(button(page, 'Open Career')).toBeVisible()
  await expect(page).toHaveScreenshot('home-light.png')
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await expect(page).toHaveScreenshot('career.png')
  await tap(page, 'More actions')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveScreenshot('card-menu.png')
})
test('U02 dark compact view, settings and narrow search', async ({ wallet: page }) => {
  await settings(page, 'Personalization')
  await tap(page, 'dark')
  await tap(page, 'Compact list')
  await expect(page).toHaveScreenshot('preferences-dark.png')
  await reopen(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await noOverflow(page)
  await expect(page).toHaveScreenshot('home-compact.png')
  await tap(page, 'Search')
  await expect(button(page, 'Open ID')).toBeVisible()
  await expect(page).toHaveScreenshot('search-compact.png')
})
test('U03 desktop overview', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(page.getByRole('link', { name: 'Help & support' })).toBeVisible()
  await expect(page).toHaveScreenshot('desktop.png')
})

test('U04 tablet overview and dark compact inspector', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect(button(page, 'Overview')).toBeVisible()
  await expect(page).toHaveScreenshot('tablet.png')
  await settings(page, 'Personalization')
  await tap(page, 'dark')
  await reopen(page)
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await page.mouse.move(0, 0)
  await expect(page).toHaveScreenshot('tablet-inspector.png')
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(page).toHaveScreenshot('desktop-inspector.png')
})

test('U05 narrow phone list and item options', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await createList(page, 'Groceries', [
    'Freshly ground coffee beans',
    'Milk',
    'Whole grain bread',
    'Pick up prescription',
  ])
  await tap(page, 'Milk')
  await tap(page, 'Move to category')
  await tap(page, 'Dairy')
  await page.getByRole('checkbox', { name: 'Check Whole grain bread' }).check()
  await noOverflow(page)
  await expect(page).toHaveScreenshot('list-narrow.png')
  await tap(page, 'Milk')
  await expect(page.getByRole('dialog', { name: 'Item options' })).toBeVisible()
  await expect(page).toHaveScreenshot('list-options.png')
})

test('U06 quick save and paste review', async ({ wallet: page }) => {
  await tap(page, 'Open Vehicle')
  await tap(page, 'Add detail')
  await page.getByLabel('What do you want to save?').fill('+1 202 555 0142')
  await expect(page).toHaveScreenshot('quick-save.png')
  await tap(page, 'Paste several')
  await page.getByLabel('Paste your details').fill('Dr Maya Chen\n+1 202 555 0142\n42 Maple Street')
  await expect(page).toHaveScreenshot('paste-several.png')
})

test('U07 desktop plans and tablet schedule', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await settings(page, 'Plans & upgrade')
  await expect(page.getByText('Coming soon')).toHaveCount(2)
  await page.mouse.move(0, 0)
  await expect(page).toHaveScreenshot('desktop-plans.png')
  await page.setViewportSize({ width: 760, height: 980 })
  await tap(page, 'Schedule')
  await expect(page.getByText('Nothing scheduled')).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(page).toHaveScreenshot('tablet-schedule.png')
})

test('U08 split settings for profiles and document expiry', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 760, height: 980 })
  await tap(page, 'Settings')
  const sections = page.getByRole('navigation', { name: 'Settings sections' })
  await tap(sections, 'Profiles')
  await expect(button(page, 'Add profile')).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(page).toHaveScreenshot('tablet-profiles.png')
  await page.setViewportSize({ width: 1280, height: 900 })
  await tap(sections, 'Document expiry')
  await expect(button(page, 'Scan')).toHaveCount(0)
  await page.mouse.move(0, 0)
  await expect(page).toHaveScreenshot('desktop-document-expiry.png')
})

test('U09 Hindi search and on-device voice review', async ({ wallet: page }) => {
  await page.evaluate(() => {
    class Local {
      static async available() {
        return 'available'
      }
      get processLocally() {
        return true
      }
      set processLocally(_value: boolean) {}
      onresult?: (event: unknown) => void
      start() {
        this.onresult?.({ results: [[{ transcript: 'Find my passport' }]] })
      }
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: Local })
  })
  await tap(page, 'Search')
  await tap(page, 'Voice search')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Find my passport')
  await expect(page).toHaveScreenshot('voice-review.png')
  await tap(dialog, 'Search')
  await tap(page, 'Go back')
  await settings(page, 'Personalization')
  await tap(page.getByRole('group', { name: 'App language' }), 'हिन्दी')
  await tap(page, 'वापस जाएँ')
  await tap(page, 'वापस जाएँ')
  await tap(page, 'खोजें')
  await page.getByRole('searchbox').fill('मेरा पासपोर्ट दिखाओ')
  await page.getByRole('searchbox').blur()
  await noOverflow(page)
  await expect(page).toHaveScreenshot('hindi-search.png')
})
