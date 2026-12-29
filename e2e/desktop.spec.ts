import { test, expect, tap, button, noOverflow } from './fixtures'
import { addAttachment, fillField, lock, home, reopen } from './flows/vault'

test('W01 @smoke real saved details, desktop search, masking and phone lock', async ({
  wallet: page,
}) => {
  await tap(page, 'Open Career')
  await fillField(page, 'Company', 'Northwind')
  await fillField(page, 'Employee ID', 'Example678')
  await reopen(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const input = page.getByLabel('Search cards and files')
  await input.fill('Example678')
  await expect(page.getByText('No matching cards.')).toBeVisible()
  await input.fill('NoMatchHere')
  await expect(button(page, /Career/)).toHaveCount(0)
  await input.fill('Northwind')
  await button(page, /Career/).press('Enter')
  await expect(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect(page.getByText('Example678', { exact: true })).toHaveCount(0)
  await tap(page, 'Reveal Employee ID')
  await expect(page.getByText('Example678', { exact: true })).toBeVisible()
  await tap(page, 'Hide Employee ID')
  await tap(page, 'Overview')
  await page.setViewportSize({ width: 390, height: 844 })
  await lock(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByText('Northwind')).toHaveCount(0)
})
test('W02 @portable desktop help opens independently with no opener', async ({ wallet: page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Help & support' }).click()
  const help = await popup
  await expect(help.getByRole('heading', { name: 'Help & FAQs', exact: true })).toBeVisible()
  expect(await help.evaluate(() => window.opener === null)).toBe(true)
  await help.close()
})
test('W03 U01 switch shells at the browser breakpoint without losing the session', async ({
  wallet: page,
}) => {
  for (const width of [320, 360, 390, 430, 759, 760, 1024, 1440, 390]) {
    await page.setViewportSize({ width, height: 844 })
    if (width < 760) await home(page)
    else await expect(page.getByRole('heading', { name: /Welcome back, Jaspreet/ })).toBeVisible()
    await noOverflow(page)
  }
})
test('W03 touch landscape and tablet layouts in browser mode', async ({ wallet: page }) => {
  for (const [width, height] of [
    [730, 350],
    [844, 390],
    [768, 1024],
    [1280, 850],
  ]) {
    await page.setViewportSize({ width, height })
    if (width < 760) await expect(button(page, 'Open Career')).toBeVisible()
    else await expect(page.getByRole('heading', { name: /Welcome back, Jaspreet/ })).toBeVisible()
    await noOverflow(page)
  }
})

test('W04 @portable tablet split view edits persist on phones and lock hides the workspace', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 760, height: 980 })
  await tap(page, 'Open Career')
  const list = page.getByRole('region', { name: 'My cards' })
  await expect(button(list, 'Open Career')).toHaveAttribute('aria-current', 'true')
  const left = await list.boundingBox()
  const right = await button(page, 'Company Tap to fill').boundingBox()
  expect(left!.x + left!.width).toBeLessThan(right!.x)
  await noOverflow(page)
  await fillField(page, 'Company', 'Evergreen')
  await tap(list, 'Open ID')
  await expect(page.getByText('Evergreen')).toHaveCount(0)
  await tap(list, 'Open Career')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText('Evergreen')).toBeVisible()
  await reopen(page)
  await tap(page, 'Open Career')
  await expect(page.getByText('Evergreen')).toBeVisible()
  await page.setViewportSize({ width: 1160, height: 820 })
  await tap(page, 'Lock vault')
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Workspace' })).toHaveCount(0)
  await expect(page.getByText('Evergreen')).toHaveCount(0)
})

test('W05 attachment on desktop is available in Files, Documents and search', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 1280, height: 920 })
  await tap(page, 'Open Career')
  await addAttachment(page, 'Company')
  await reopen(page)
  await tap(page, 'Open Career')
  await tap(page, 'Files (1)')
  const preview = 'Preview pocket-vault-192.png'
  await expect(button(page, preview)).toBeVisible()
  await tap(page, 'Details')
  await expect(button(page, preview)).toHaveCount(0)
  await tap(page, 'Documents')
  const input = page.getByLabel('Search cards and files')
  await input.fill('missing.pdf')
  await expect(page.getByText('No matching documents.')).toBeVisible()
  await input.fill('192.png')
  await tap(page, preview)
  await expect(page.getByRole('dialog', { name: 'pocket-vault-192.png' })).toBeVisible()
  await page.goBack()
  await tap(page, 'Overview')
  await input.fill('192.png')
  await expect(button(page, 'Open Career')).toBeVisible()
  await expect(button(page, preview)).toBeVisible()
})

test('W06 @portable secondary pages keep desktop navigation and use the available width', async ({
  wallet: page,
}) => {
  const navigation = page.getByRole('navigation', { name: 'Workspace' })
  const main = page.getByRole('main')
  for (const width of [760, 1024, 1440]) {
    await page.setViewportSize({ width, height: 940 })
    async function checkPage(title: string) {
      await expect(main.getByRole('heading', { name: title, exact: true }).first()).toBeVisible()
      await expect(navigation).toBeVisible()
      const rail = await navigation.boundingBox()
      const content = await main.boundingBox()
      expect(content!.x).toBeGreaterThanOrEqual(rail!.x + rail!.width)
      expect(content!.width).toBeGreaterThan((width - rail!.width) * 0.85)
      await noOverflow(page)
    }
    await tap(navigation, 'Schedule')
    await checkPage('Schedule')
    await tap(page, 'Add event')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(Math.abs(box!.y + box!.height / 2 - 470)).toBeLessThan(3)
    await page.keyboard.press('Escape')
    await tap(navigation, 'All details')
    await checkPage('All details')
    await tap(page, 'Profiles')
    await checkPage('Profiles')
    await tap(navigation, 'Recovery')
    await checkPage('Settings')
    await expect(page.getByRole('region', { name: 'Security', exact: true })).toBeVisible()
    await tap(navigation, 'Settings')
    await checkPage('Settings')
    const sections = page.getByRole('navigation', { name: 'Settings sections' })
    for (const name of [
      'Profiles',
      'Personalization',
      'Document expiry',
      'Categories',
      'Security',
      'Lock',
      'Data',
      'Storage',
      'App',
      'Plans & upgrade',
    ]) {
      await tap(sections, name)
      await expect(button(sections, name)).toHaveAttribute('aria-current', 'page')
      const detail = page.getByRole('region', { name, exact: true })
      await expect(detail).toBeVisible()
      const menu = await sections.boundingBox()
      const panel = await detail.boundingBox()
      expect(panel!.x).toBeGreaterThan(menu!.x + menu!.width)
      expect(panel!.width).toBeGreaterThan((await main.boundingBox())!.width * 0.6)
      await noOverflow(page)
    }
    await tap(navigation, 'All cards')
    await tap(page, 'Manage cards')
    await checkPage('All cards')
    await tap(page, 'Add card')
    await tap(page, 'Use a template')
    await checkPage('Card templates')
    await tap(navigation, 'Overview')
    await tap(page, 'All sets')
    await checkPage('My sets')
    await tap(navigation, 'Overview')
  }
})

test('W07 plans survive resizing and open the public site without vault context', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await tap(page, 'Settings')
  await tap(page, 'Plans & upgrade')
  const link = page.getByRole('link', { name: 'View plans on pocketvault.com' })
  for (const width of [320, 760, 1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(link).toBeVisible()
    await expect(page.getByText('Current plan', { exact: true })).toBeVisible()
    await expect(page.getByText('Coming soon', { exact: true })).toBeVisible()
    await noOverflow(page)
  }
  const url = 'https://pocketvault.com/'
  await expect(link).toHaveAttribute('href', url)
  await page
    .context()
    .route('https://pocketvault.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: 'Plan placeholder' }),
    )
  const popup = page.waitForEvent('popup')
  await link.click()
  const site = await popup
  await expect(site).toHaveURL(url)
  expect(await site.evaluate(() => [window.opener === null, document.referrer])).toEqual([true, ''])
  await site.close()
  await expect(link).toBeVisible()
})

test('W08 workspace keeps data tools, set creation and lock in context', async ({
  wallet: page,
}) => {
  await page.setViewportSize({ width: 1280, height: 860 })
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  const main = page.getByRole('main')
  await tap(nav, 'Recovery')
  await tap(main, 'Data')
  await expect(button(nav, 'Settings')).toHaveAttribute('aria-current', 'page')
  for (const name of ['Recycle bin', 'Scan a document']) {
    await tap(main, name)
    await expect(main.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(nav).toBeVisible()
    await noOverflow(page)
    await tap(main, 'Go back')
    await expect(page.getByRole('region', { name: 'Data', exact: true })).toBeVisible()
  }
  await tap(main, 'Document expiry')
  await expect(main.getByRole('heading', { name: 'Document expiry' })).toBeVisible()
  await tap(main, 'Scan')
  await tap(main, 'Go back')
  await expect(page.getByRole('region', { name: 'Document expiry' })).toBeVisible()
  const sections = page.getByRole('navigation', { name: 'Settings sections' })
  await tap(sections, 'Profiles')
  await tap(main, 'Add profile')
  await tap(main, 'Cancel')
  await expect(page.getByRole('region', { name: 'Profiles' })).toBeVisible()
  await expect(sections).toBeVisible()
  await tap(nav, 'Overview')
  await tap(page, 'All sets')
  await tap(page, 'Create a set')
  await expect(page.getByLabel('Set name')).toBeVisible()
  const groups = page.locator('.form-group')
  expect((await groups.nth(1).boundingBox())!.x).toBeGreaterThan(
    (await groups.first().boundingBox())!.x,
  )
  await noOverflow(page)
  await tap(nav, 'Lock vault')
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(nav).toHaveCount(0)
  const intro = await page.getByRole('complementary').boundingBox()
  const form = await main.boundingBox()
  expect(form!.x).toBeGreaterThan(intro!.x + intro!.width)
  await expect(
    page.getByText('Encrypted on this device', { exact: true }).filter({ visible: true }),
  ).toHaveCount(1)
  await noOverflow(page)
})

test('W09 workspace buttons follow mobile theme and leather changes', async ({ wallet: page }) => {
  const main = page.getByRole('main')
  const home = button(main, 'View Home')
  // Compare settled theme colors, never a frame of the button's color transition.
  const settledColor = () =>
    home.evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished))
      return getComputedStyle(element).backgroundColor
    })
  await tap(page, 'Settings')
  await tap(page, 'Personalization')
  const cognac = await settledColor()
  await page.setViewportSize({ width: 1280, height: 900 })
  const sections = page.getByRole('navigation', { name: 'Settings sections' })
  await expect(sections).toBeVisible()
  await expect(home).toHaveCSS('background-color', cognac)
  await tap(main, 'Olive')
  await expect(home).not.toHaveCSS('background-color', cognac)
  const olive = await settledColor()
  await tap(main, 'dark')
  await expect(home).not.toHaveCSS('background-color', olive)
  const darkOlive = await settledColor()
  await tap(sections, 'Profiles')
  await expect(button(main, 'Add profile')).toHaveCSS('background-color', darkOlive)
  await tap(page.getByRole('navigation', { name: 'Workspace' }), 'Overview')
  await expect(button(main, 'All cards')).toHaveCSS('background-color', darkOlive)
  await tap(page, 'Settings')
  await tap(sections, 'Document expiry')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(sections).toHaveCount(0)
  await expect(main.getByRole('heading', { name: 'Document expiry' })).toBeVisible()
  await tap(main, 'Go back')
  await tap(main, 'Personalization')
  await expect(home).toHaveCSS('background-color', darkOlive)
})
