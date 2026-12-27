import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  outputDir: 'coverage/browser',
  use: { ...base.use, baseURL: 'http://localhost:4183' },
  projects: [
    {
      name: 'coverage',
      testIgnore: /visual\.spec\.ts/,
      use: { browserName: 'chromium', isMobile: true },
    },
  ],
  webServer: {
    command:
      'pnpm exec vite preview --outDir coverage/www --host 127.0.0.1 --port 4183 --strictPort',
    url: 'http://127.0.0.1:4183',
    reuseExistingServer: false,
  },
})
