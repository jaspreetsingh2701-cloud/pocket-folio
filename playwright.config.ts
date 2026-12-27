import { defineConfig } from '@playwright/test'

// Chromium requires a hostname rather than an IP address for WebAuthn.
const baseURL = 'http://localhost:4173'
const visual = /visual\.spec\.ts/
const portable = /@(portable|smoke)\b/

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  updateSnapshots: 'none',
  timeout: 75_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.002 },
  },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    contextOptions: { reducedMotion: 'reduce' },
    locale: 'en-US',
    timezoneId: 'Asia/Kolkata',
    colorScheme: 'light',
    actionTimeout: 12_000,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: [
    { name: 'chromium', testIgnore: visual, use: { browserName: 'chromium', isMobile: true } },
    { name: 'visual', testMatch: visual, use: { browserName: 'chromium', isMobile: true } },
    { name: 'firefox', testIgnore: visual, grep: portable, use: { browserName: 'firefox' } },
    {
      name: 'webkit',
      testIgnore: visual,
      grep: portable,
      use: { browserName: 'webkit', isMobile: true },
    },
  ],
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
