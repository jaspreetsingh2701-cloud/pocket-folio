import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    include: ['src/**/*.test.{js,ts,tsx}', 'scripts/**/*.test.ts'],
    testTimeout: 30_000,
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,ts,tsx}'],
      exclude: ['**/*.test.*', '**/*.d.ts'],
      reportsDirectory: 'coverage/unit',
      reporter: ['text-summary', 'json', 'json-summary', ['html', { subdir: 'html' }], 'lcovonly'],
    },
  },
})
