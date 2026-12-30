import { test, expect, tap, button } from './fixtures'
import { createVault, enterPassword, home, settings } from './flows/vault'

test('H05 @critical vault and public pages deliver the browser policy', async ({ request }) => {
  for (const path of [
    '/',
    '/index.html',
    '/refresh.html',
    '/privacy.html',
    '/terms.html',
    '/security.html',
    '/contact.html',
    '/help.html',
    '/delete-data.html',
    '/sw.js',
  ]) {
    const response = await request.get(path)
    expect(response.ok(), path).toBe(true)
    const headers = response.headers()
    const policy = headers['content-security-policy']
    expect(policy).toContain("default-src 'none'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).toContain("base-uri 'none'")
    expect(policy).toContain("form-action 'none'")
    expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval';")
    expect(policy).toContain("worker-src 'self';")
    expect(policy).not.toContain("'unsafe-eval'")
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['permissions-policy']).toContain(
      'microphone=(self), on-device-speech-recognition=(self)',
    )
    expect(headers['referrer-policy']).toBe('no-referrer')
    if (path.endsWith('.js')) continue
    const html = await response.text()
    expect(html).toContain(
      `http-equiv="Content-Security-Policy" content="${policy.split('; frame-ancestors')[0]}"`,
    )
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)/i)
    expect(html).toContain('name="referrer" content="no-referrer"')
  }
})

test('H06 @critical cached PWA keeps its policy and requires offline authentication', async ({
  page,
  context,
}) => {
  await createVault(page)
  await settings(page, 'App')
  await expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })
  await context.setOffline(true)
  const navigation = await page.reload()
  expect(navigation?.fromServiceWorker()).toBe(true)
  expect(navigation?.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    'content',
    /script-src 'self'/,
  )
  await enterPassword(page)
  await home(page)
})

test('V13 @critical returning from the back-forward cache locks even with auto-lock off', async ({
  wallet: page,
}) => {
  await settings(page, 'Lock')
  await tap(page, /^Auto-lock,/)
  await page.getByRole('option', { name: 'Never', exact: true }).click()
  await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(button(page, 'Unlock vault')).toBeVisible()
  await expect(page.getByText(/Jaspreet/)).toHaveCount(0)
  await enterPassword(page)
  await home(page)
})
