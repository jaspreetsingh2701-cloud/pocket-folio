import { test, expect, button, tap, noOverflow, back } from './fixtures'
import { chooseCards, fillField, reopen, settings, enterPassword } from './flows/vault'

test('VS01 @portable local Hindi and Hinglish search and independent preferences survive locking', async ({
  wallet: page,
}) => {
  await expect(button(page, 'Language')).toHaveCount(0)
  await settings(page, 'Personalization')
  await tap(page.getByRole('group', { name: 'Voice search language' }), 'हिन्दी')
  await reopen(page)
  await tap(page, 'Search')
  const box = page.getByRole('searchbox')
  for (const query of [
    'Find all passports',
    'Mera passport dikhao',
    'मेरा पासपोर्ट दिखाओ',
    'पासपोर्ट नंबर',
  ]) {
    await box.fill(query)
    await expect(button(page, 'Open ID')).toBeVisible()
  }
  await back(page)
  await settings(page, 'Personalization')
  await tap(page.getByRole('group', { name: 'App language' }), 'हिन्दी')
  await tap(page, 'वापस जाएँ')
  await tap(page, 'वापस जाएँ')
  await tap(page, 'खोजें')
  await box.fill('पासपोर्ट नंबर')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.getByRole('heading', { name: 'वॉल्ट में खोजें' })).toBeVisible()
  await expect(box).toHaveValue('पासपोर्ट नंबर')
  await expect(button(page, 'पासपोर्ट नंबर')).toBeVisible()
  await page.setViewportSize({ width: 320, height: 660 })
  await noOverflow(page)
  await tap(page, 'वापस जाएँ')
  await expect(page.getByText(/Jaspreet का वॉल्ट/)).toBeVisible()
  await noOverflow(page)
  await page.reload()
  await expect(button(page, 'वॉल्ट खोलें')).toBeVisible()
  await enterPassword(page)
  await tap(page, 'सेटिंग')
  await tap(page, 'पसंद के अनुसार')
  await expect(
    button(page.getByRole('group', { name: 'बोलकर खोजने की भाषा' }), 'हिन्दी'),
  ).toHaveAttribute('aria-pressed', 'true')
  await tap(page.getByRole('group', { name: 'ऐप की भाषा' }), 'English')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('VS02 @critical unavailable offline speech never starts the network recognizer', async ({
  wallet: page,
}) => {
  await page.evaluate(() => {
    class CloudOnly {
      start() {
        throw Error('unexpected microphone use')
      }
    }
    Object.assign(window, { SpeechRecognition: CloudOnly })
  })
  await tap(page, 'Search')
  await tap(page, 'Voice search')
  await expect(page.getByText('Voice unavailable')).toBeVisible()
  await tap(page, 'Type instead')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.getByRole('searchbox').fill('no matching thing')
  await tap(page, 'Find my passport')
  await expect(button(page, 'Open ID')).toBeVisible()
})

test('VS03 voice preview, locale, retry, abort and desktop results', async ({ wallet: page }) => {
  await page.evaluate(() => {
    class Local {
      static async available(options: { langs: string[]; processLocally: boolean }) {
        return options.processLocally ? 'available' : 'unavailable'
      }
      lang = ''
      private local = false
      get processLocally() {
        return this.local
      }
      set processLocally(value: boolean) {
        this.local = value
      }
      onresult?: (result: unknown) => void
      start() {
        if (!this.local) throw Error('No cloud recognition')
        const transcript = this.lang === 'hi-IN' ? 'मेरा पासपोर्ट दिखाओ' : 'Find my passport'
        this.onresult?.({ results: [[{ transcript }]] })
      }
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: Local })
  })
  await tap(page, 'Voice search')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Find my passport')
  await back(page)
  await settings(page, 'Personalization')
  await tap(page.getByRole('group', { name: 'Voice search language' }), 'हिन्दी')
  await tap(page, 'Go back')
  await tap(page, 'Go back')
  await tap(page, 'Voice search')
  await expect(sheet).toContainText('मेरा पासपोर्ट दिखाओ')
  await tap(sheet, 'Try again')
  await tap(sheet, 'Search')
  await expect(page.getByRole('searchbox')).toHaveValue('मेरा पासपोर्ट दिखाओ')
  await expect(button(page, 'Open ID')).toBeVisible()
  await tap(page, 'Voice search')
  await back(page)
  await expect(sheet).toHaveCount(0)
  await tap(page, 'Go back')
  await page.setViewportSize({ width: 1024, height: 800 })
  await tap(page, 'Voice search')
  await tap(sheet, 'Search')
  await expect(page.getByLabel('Search cards and files')).toHaveValue('मेरा पासपोर्ट दिखाओ')
  await expect(button(page, 'Open ID')).toBeVisible()
  await noOverflow(page)
})

test('VS04 @critical family searches require fresh consent and expose no private answers', async ({
  wallet: page,
}) => {
  await tap(page, 'Open ID')
  await fillField(page, 'Passport number', 'ExampleZX73194')
  await reopen(page)
  await settings(page, 'Profiles')
  await tap(page, 'Add profile')
  await chooseCards(page, 'Morgan')
  await tap(page, 'Search')
  const input = page.getByRole('searchbox')
  await input.fill('Find family passports')
  await expect(page.getByText(/Jaspreet/)).toHaveCount(0)
  await input.press('Enter')
  await tap(page, 'Just me')
  await expect(page.getByText(/Jaspreet/)).toHaveCount(0)
  await tap(page, 'Include other profiles')
  await tap(page, 'Include all')
  await tap(page, /Jaspreet · Passport number/)
  await expect(page.getByRole('dialog')).toContainText('••••')
  await expect(page.locator('body')).not.toContainText('73194')
  await tap(page, 'Back to results')
  await input.fill('ExampleZX73194')
  await expect(button(page, 'My profile')).toHaveAttribute('aria-pressed', 'true')
  await tap(page, 'All profiles')
  await tap(page, 'Include all')
  await expect(page.getByText('0 results')).toBeVisible()
  await input.fill('पासपोर्ट')
  await expect(page.getByText(/Jaspreet/)).toHaveCount(0)
  await tap(page, 'Go back')
  await expect(page.getByText(/Morgan.s pocket/)).toBeVisible()
})
