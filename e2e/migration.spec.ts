import { test, tap, expect, button } from './fixtures'
import { beginSetup, enterPassword, home, lock } from './flows/vault'

test('I03 legacy wallet and profile migrate once, clear old preferences and survive a lock', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('pocket-folio-profile-name-v1', 'Sample')
    localStorage.setItem(
      'pocket-folio-cards-v2',
      JSON.stringify(
        ['Pay', 'EPF', 'Work'].map((title, index) => ({
          id: ['pay', 'pf', 'work'][index],
          title,
          owner: 'Sample',
          tone: 'sky',
          fields: [{ id: 'ref-' + index, label: 'Legacy reference', value: 'Example ' + index }],
        })),
      ),
    )
  })
  await beginSetup(page)
  await home(page)
  expect(
    await page.evaluate(() =>
      ['pocket-folio-profile-name-v1', 'pocket-folio-cards-v2'].every(
        (key) => localStorage.getItem(key) === null,
      ),
    ),
  ).toBe(true)
  await lock(page)
  await enterPassword(page)
  for (const [index, title] of ['Pay', 'EPF', 'Work'].entries()) {
    await tap(page, 'Open ' + title)
    if (title === 'Work') await tap(page, /^Current employment/)
    await expect(button(page, 'Legacy reference Example ' + index)).toHaveCount(1)
    await tap(page, 'Go back')
  }
})
