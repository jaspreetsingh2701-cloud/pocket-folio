// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { AttachmentViewer } from './AttachmentViewer'
import { StoragePanel } from './StoragePanel'
import { ConfirmationContext } from './useConfirmation'
import { DocumentScan } from './DocumentScan'
import { ExportDetails } from './ExportDetails'
import type { Wallet } from './mobileData'

vi.mock('./readDocument', () => ({
  readDocument: vi.fn().mockRejectedValue(Error('OCR unavailable')),
}))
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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const click = (name: string) => fireEvent.click(screen.getByText(name))
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

const file = {
  id: 'scan',
  name: 'scan.png',
  size: 42,
  mimeType: 'image/png',
  dataUrl: 'data:image/png;base64,AQID',
}
const card: Wallet = {
  id: 'id',
  title: 'Identity',
  owner: 'Example',
  tone: 'blue',
  fields: [
    { id: 'name', label: 'Name', value: 'Example' },
    { id: 'proof', label: 'Proof', value: '', attachments: [file] },
  ],
}
const showFile = () => {
  const navigate = vi.fn()
  render(
    <AttachmentViewer file={file} index={0} count={2} onClose={vi.fn()} onNavigate={navigate} />,
  )
  return navigate
}
test('only horizontal swipes on unzoomed attachments navigate within bounds', () => {
  const navigate = showFile()
  const image = screen.getByAltText(file.name)
  function drag(x: number, y: number) {
    fireEvent.touchStart(image, { touches: [{ clientX: 160, clientY: 100 }] })
    fireEvent.touchEnd(image, { changedTouches: [{ clientX: x, clientY: y }] })
  }
  drag(320, 100)
  drag(10, 260)
  drag(10, 100)
  expect(navigate.mock.calls).toEqual([[1]])
  fireEvent.click(screen.getByLabelText('Zoom in'))
  drag(10, 100)
  expect(navigate).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByLabelText('Next file'))
  expect(navigate).toHaveBeenCalledTimes(2)
  fireEvent.error(image)
  expect(screen.getByText(/cannot be displayed/)).toBeTruthy()
})
test('sharing hands off only the selected file, tolerates cancellation and explains errors', async () => {
  const share = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('cancel', 'AbortError'))
    .mockRejectedValueOnce(Error('unavailable'))
  vi.stubGlobal('navigator', { share, canShare: () => true })
  showFile()
  click('Share')
  await waitFor(() => expect(share).toHaveBeenCalledOnce())
  expect(share.mock.calls[0][0].files).toMatchObject([{ name: file.name, type: 'image/png' }])
  expect(screen.queryByText(/Could not share/)).toBeNull()
  click('Share')
  await screen.findByText(/Could not share/)
})
test('unsupported file sharing falls back to the named download', async () => {
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  showFile()
  click('Share')
  await waitFor(() => expect(download).toHaveBeenCalledOnce())
  expect(download.mock.instances[0]).toMatchObject({ download: file.name, href: file.dataUrl })
})
function storagePanel() {
  const ask = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const remove = vi.fn()
  const other = {
    ...card,
    id: 'other',
    fields: [
      {
        id: 'large',
        label: 'Image',
        value: '',
        attachments: [{ ...file, id: 'b', name: 'large.png', size: 5000 }],
      },
    ],
  }
  const data = { wallets: [{ ...card, subcards: [other] }], forms: [], profileName: 'Example' }
  render(
    <ConfirmationContext.Provider value={ask}>
      <StoragePanel data={data} onRemove={remove} />
    </ConfirmationContext.Provider>,
  )
  return { ask, remove }
}
test('unavailable estimates do not block review and deleting requires confirmation', async () => {
  const { ask, remove } = storagePanel()
  await screen.findByText(/estimates are unavailable/)
  const files = screen.getAllByRole('button', { name: /Delete .*png/ })
  expect(files[0].getAttribute('aria-label')).toBe('Delete large.png')
  fireEvent.click(files[1])
  await waitFor(() => expect(ask).toHaveBeenCalledOnce())
  expect(remove).not.toHaveBeenCalled()
  fireEvent.click(files[1])
  await waitFor(() => expect(remove).toHaveBeenCalledWith(file))
})
test('storage estimate and persistence failures allow retry without losing data', async () => {
  const estimate = vi
    .fn()
    .mockRejectedValueOnce(Error('estimate blocked'))
    .mockResolvedValue({ usage: 100, quota: 10000 })
  const persist = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(true)
  const persisted = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true)
  vi.stubGlobal('navigator', { storage: { estimate, persist, persisted } })
  storagePanel()
  await screen.findByText('estimate blocked')
  fireEvent.click(screen.getByLabelText('Refresh storage usage'))
  fireEvent.click(await screen.findByText('Request persistent storage'))
  await screen.findByText('Could not request persistent storage.')
  click('Request persistent storage')
  await waitFor(() => expect(screen.queryByText('Request persistent storage')).toBeNull())
  expect(estimate).toHaveBeenCalledTimes(3)
})
test('excluding attachments clears any selection that contains only a file', () => {
  const other = {
    ...card,
    id: 'other',
    title: 'Work',
    fields: [{ id: 'company', label: 'Company', value: 'Studio' }],
  }
  render(<ExportDetails cards={[card, other]} title="Export" picked={['name']} onClose={vi.fn()} />)
  expect(screen.getByText('Preview PDF (1)')).toBeTruthy()
  click('Include images and attached PDF names')
  click('Select all')
  expect(screen.getByText('Preview PDF (3)')).toBeTruthy()
  click('Include images and attached PDF names')
  expect(screen.getByText('Preview PDF (2)')).toBeTruthy()
  fireEvent.click(screen.getAllByText('Clear')[0])
  expect(screen.getByText('Preview PDF (1)')).toBeTruthy()
})
test('manual scan fallback requires confirmation after edits and keeps details private on retry', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
  const save = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(undefined)
  render(<DocumentScan cards={[card]} onBack={vi.fn()} onSave={save} />)
  const upload = screen.getByLabelText('Choose photo')
  fireEvent.change(upload, {
    target: { files: [new File(['x'], 'file.txt', { type: 'text/plain' })] },
  })
  expect(screen.getByText(/up to 20 MB/)).toBeTruthy()
  const image = new File(['image'], 'image.png', { type: 'image/png' })
  fireEvent.change(upload, { target: { files: [image] } })
  await screen.findByText(/Could not read this image/)
  fill('Detail name', 'Registration')
  fill('Extracted text', 'Recorded')
  click('I checked the details')
  fill('Valid until (optional)', '2030-05-03')
  click('Check duplicates & save')
  expect(save).not.toHaveBeenCalled()
  click('I checked the details')
  click('Check duplicates & save')
  await screen.findByText(/Could not save the image/)
  click('Check duplicates & save')
  await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
  expect(save).toHaveBeenLastCalledWith(
    card,
    expect.objectContaining({ label: 'Registration', expiresOn: '2030-05-03', sensitive: true }),
    image,
  )
})
