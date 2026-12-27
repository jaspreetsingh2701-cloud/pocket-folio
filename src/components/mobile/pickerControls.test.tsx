// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { LocationPicker } from './LocationPicker'
import { WalletPicker } from './WalletPicker'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('picker handles keyboard limits and filtered Enter without accepting empty results', () => {
  const change = vi.fn()
  const options = Array.from({ length: 10 }, (_, i) => ({ value: i, label: 'Item ' + i }))
  render(<WalletPicker label="Choice" value={3} options={options} onChange={change} />)
  fireEvent.click(screen.getByLabelText('Choice, Item 3'))
  const search = screen.getByRole('searchbox')
  const press = (key: string, target: Element = document.activeElement!) =>
    fireEvent.keyDown(target, { key })
  for (const [key, index] of [
    ['End', 9],
    ['ArrowDown', 9],
    ['Home', 0],
    ['ArrowUp', 0],
    ['ArrowDown', 1],
  ] as const) {
    press(key)
    expect(document.activeElement?.textContent).toBe('Item ' + index)
  }
  press('ArrowUp', search)
  expect(document.activeElement?.textContent).toBe('Item 9')
  fireEvent.change(search, { target: { value: 'missing' } })
  press('Enter', search)
  expect(change).not.toHaveBeenCalled()
  fireEvent.change(search, { target: { value: '8' } })
  press('Enter', search)
  expect(change).toHaveBeenCalledWith(8)
})

test('location paste validates links and tolerates blocked clipboard access', async () => {
  const change = vi.fn()
  const url = 'https://maps.app.goo.gl/Example123'
  const readText = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce('unrelated')
    .mockResolvedValueOnce(url)
  vi.stubGlobal('navigator', { clipboard: { readText } })
  render(<LocationPicker value="" onChange={change} />)
  fireEvent.click(screen.getByText('Choose location'))
  const paste = screen.getByText('Paste from Maps')
  fireEvent.click(paste)
  await screen.findByText(/Paste the link into/)
  fireEvent.click(paste)
  await screen.findByText(/Copy a Google Maps link/)
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(paste)
  await screen.findByDisplayValue(url)
  fireEvent.click(screen.getByText('Use this location'))
  expect(change).toHaveBeenCalledWith(url)
})
