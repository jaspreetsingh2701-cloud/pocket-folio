// @vitest-environment jsdom
import { cleanup, render, fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, afterEach, test, expect, vi } from 'vitest'
import { MobileAllCards } from './MobileAllCards'
import { DetailRow } from './DetailRow'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(cleanup)
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
function library(compact: boolean) {
  const cards = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Old'].map((title, i) => ({
    id: 'custom-' + i,
    title,
    owner: 'Example',
    tone: 'blue',
    fields: [],
    pinned: i < 3,
    archived: i === 5,
  }))
  const handlers = {
    onDelete: vi.fn(),
    onReorder: vi.fn(),
    onTogglePin: vi.fn(),
    onArchive: vi.fn(),
    onRestore: vi.fn(),
    onDuplicate: vi.fn(),
    onOpen: vi.fn(),
    onAdd: vi.fn(),
    onBack: vi.fn(),
  }
  render(<MobileAllCards {...handlers} cards={cards} compact={compact} haptics={false} />)
  return { cards, ...handlers }
}
test.each([true, false])(
  'move actions preserve pin boundaries and archived cards in compact mode %s',
  (compact) => {
    const { cards, onReorder, onRestore } = library(compact)
    click('Fourth options')
    click('Move up')
    expect(onReorder).not.toHaveBeenCalled()
    click('Move down')
    expect(onReorder).toHaveBeenCalledWith([
      cards[0],
      cards[1],
      cards[2],
      cards[4],
      cards[3],
      cards[5],
    ])
    click('Restore')
    expect(onRestore).toHaveBeenCalledWith(cards[5])
  },
)
test('pin replacement waits for the user to choose which card to unpin', () => {
  const { cards, onTogglePin } = library(true)
  click('Pin Fourth')
  expect(onTogglePin).not.toHaveBeenCalled()
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Second'))
  expect(onTogglePin).toHaveBeenCalledWith(cards[3], cards[1].id)
  click('3 of 3 pinned')
  fireEvent.click(within(screen.getByRole('dialog')).getByText('First'))
  expect(onTogglePin).toHaveBeenLastCalledWith(cards[0])
})
test('custom card actions target the chosen card and dismiss the menu', () => {
  const { cards, onDuplicate, onDelete, onArchive } = library(true)
  for (const [label, handler] of [
    ['Duplicate', onDuplicate],
    ['Archive', onArchive],
    ['Move to recycle bin', onDelete],
  ] as const) {
    click('Fourth options')
    click(label)
    expect(handler).toHaveBeenCalledWith(cards[3])
    expect(screen.queryByRole('dialog')).toBeNull()
  }
})
function detail() {
  const field = { id: 'name', label: 'Name', value: 'Example' }
  const actions = {
    onToggle: vi.fn(),
    onFavourite: vi.fn(),
    onMoveField: vi.fn(),
    onDeleteField: vi.fn(),
    onEditField: vi.fn(),
    onSaveValue: vi.fn(),
    onCheckTimeline: vi.fn(),
    wallet: { fields: [field] },
  }
  const onFiles = vi.fn(),
    onTransfer = vi.fn()
  render(
    <DetailRow
      field={field}
      picked={false}
      tapToEdit={false}
      copied={false}
      canDelete
      focused={false}
      actions={actions}
      autoHide
      onFiles={onFiles}
      onTransfer={onTransfer}
    />,
  )
  return { field, actions, onTransfer, onFiles }
}
test('manage detail keeps selection, file access and transfer independent', () => {
  const { field, actions, onFiles, onTransfer } = detail()
  for (const action of [
    'Select for copying',
    'Move to another card',
    'Attachments',
    'Add to favourites',
  ]) {
    click('Manage Name')
    click(action)
  }
  expect(actions.onToggle).toHaveBeenCalledWith(field)
  expect(actions.onFavourite).toHaveBeenCalledWith(field)
  expect(onTransfer).toHaveBeenCalledOnce()
  expect(onFiles).toHaveBeenCalledOnce()
  expect(actions.onDeleteField).not.toHaveBeenCalled()
})
test('draft is passed to advanced settings without committing it', () => {
  const { field, actions } = detail()
  click('Manage Name')
  click('Edit value')
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Draft' } })
  click('Manage Name')
  click('Edit detail settings')
  expect(actions.onEditField).toHaveBeenCalledWith({ ...field, value: 'Draft' })
  expect(actions.onSaveValue).not.toHaveBeenCalled()
})
