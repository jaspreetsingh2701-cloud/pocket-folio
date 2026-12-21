import { test as base, expect, type Page } from '@playwright/test'
import { createVault } from './flows/vault'

export { expect }
export const test = base.extend<{ wallet: Page; guard: void }>({
  guard: [
    async ({ context }, use) => {
      const issues: string[] = []
      context.on('weberror', (error) => issues.push(error.error().name))
      context.on('dialog', async (dialog) => {
        issues.push('Unexpected native ' + dialog.type())
        await dialog.dismiss()
      })
      await use()
      expect(issues).toEqual([])
    },
    { auto: true },
  ],
  wallet: async ({ page }, provide) => {
    await createVault(page)
    await provide(page)
  },
})

export * from './flows/controls'
