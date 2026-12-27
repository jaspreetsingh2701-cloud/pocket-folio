import { test as base, expect, type Page } from '@playwright/test'
import { createVault } from './flows/vault'
import { collectLines } from './flows/coverage'

export { expect }
export const test = base.extend<{ wallet: Page; guard: void }>({
  guard: [
    async ({ context }, use, info) => {
      const flush = info.project.name === 'coverage' ? await collectLines(context, info) : undefined
      const issues: string[] = []
      context.on('weberror', (error) => issues.push(error.error().name))
      context.on('dialog', async (dialog) => {
        issues.push('Unexpected native ' + dialog.type())
        await dialog.dismiss()
      })
      await use()
      await flush?.()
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
