import { expect, type Page, type Locator } from '@playwright/test'
export function button(parent: Page | Locator, name: string | RegExp) {
  return parent.getByRole('button', { name, exact: typeof name === 'string' })
}
export async function tap(parent: Page | Locator, name: string | RegExp) {
  await button(parent, name).click()
}
export async function back(page: Page) {
  await page.evaluate(() => history.back())
}
export async function noOverflow(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
    .toBeLessThanOrEqual(1)
}

// Use Chromium's native touch pipeline so browser scrolling can cancel an
// incorrectly configured drag. Mouse events alone cannot detect this regression.
export async function dragByTouch(page: Page, handle: Locator, target: Locator, preview: Locator) {
  const from = await handle.boundingBox()
  const to = await target.boundingBox()
  if (!from || !to) throw new Error('Both drag handles must be visible')
  const x = from.x + from.width / 2
  const y = from.y + from.height / 2
  const end = to.y + to.height / 2
  const client = await page.context().newCDPSession(page)
  try {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let step = 1; step <= 8; step++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y + ((end - y) * step) / 8 }],
      })
    }
    await expect(preview).toBeVisible()
    await expect
      .poll(async () => Math.abs((await target.boundingBox())!.y - to.y))
      .toBeGreaterThan(10)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(preview).toBeHidden()
  } finally {
    await client.detach()
  }
}
