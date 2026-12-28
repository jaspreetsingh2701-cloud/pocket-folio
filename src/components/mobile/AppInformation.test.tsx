// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AppInformation } from './AppInformation'
import { checkWebUpdate } from './appInfo'

vi.mock('./appInfo', () => ({
  readAppInfo: async () => ({ native: false, rows: { Version: '1.0.0', Build: '17' } }),
  checkWebUpdate: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

test('one update check at a time, with controls restored after failure and retry', async () => {
  vi.stubEnv('DEV', false)
  vi.mocked(checkWebUpdate)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce('Pocket Vault is up to date.')
  render(<AppInformation />)
  const check = await screen.findByRole('button', { name: 'Check for updates' })
  fireEvent.click(check)
  fireEvent.click(check)
  expect(checkWebUpdate).toHaveBeenCalledOnce()
  expect(screen.getByText('Copy app information').hasAttribute('disabled')).toBe(true)
  await screen.findByText(/Could not check/)
  fireEvent.click(check)
  await screen.findByText('Pocket Vault is up to date.')
  expect(screen.getByText('Copy app information').hasAttribute('disabled')).toBe(false)
})
