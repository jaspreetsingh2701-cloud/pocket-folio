// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { MobileForms } from './MobileForms'
import { MobileEmploymentHistory } from './MobileEmploymentHistory'
import { SmartForms, ReviewAnswers } from './SmartForms'
import { InformationPage } from '../InformationPage'
import type { Wallet } from './mobileData'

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

const nameField = { id: 'name', label: 'Full name', value: 'Example' }
const privateField = { id: 'pin', label: 'Access code', value: '4321', sensitive: true }
const email = { id: 'email', label: 'Email', type: 'email' as const, value: '' }
const card: Wallet = {
  id: 'id',
  title: 'Passport',
  fields: [nameField, privateField, email],
  owner: 'Example',
  tone: 'blue',
}

test('set editor validates required choices and retains only selected answers', () => {
  const notify = vi.fn(),
    save = vi.fn()
  render(<MobileForms cards={[card]} onNotify={notify} onBack={vi.fn()} onSave={save} />)
  click('Save set')
  expect(notify).toHaveBeenCalledWith('Enter a set name')
  fill('Set name', ' Registration ')
  click('Save set')
  expect(notify).toHaveBeenCalledWith('Choose at least one field')
  click('Full name')
  click('Access code')
  click('Access code')
  click('Add your own question')
  click('Add question')
  expect(notify).toHaveBeenCalledWith('Enter a question and answer first')
  for (const label of ['Obsolete', 'Language']) {
    fill('Question', label)
    fill('Answer', ' English ')
    click('Add question')
  }
  fireEvent.click(screen.getByLabelText('Remove Obsolete'))
  click('Save set')
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Registration',
      fieldIds: ['name'],
      customFields: [expect.objectContaining({ label: 'Language', value: 'English' })],
    }),
  )
})

test('invalid end dates block employment creation and a successful save clears the draft', () => {
  const add = vi.fn()
  render(<MobileEmploymentHistory records={[]} onBack={vi.fn()} onAdd={add} />)
  click('Add employment details')
  fill('Company', ' Studio ')
  fill('Joining date', '2025-06-02')
  fill('Exit date', '2025-05-01')
  click('Save employment')
  expect(add).not.toHaveBeenCalled()
  fill('Work location', 'London')
  fill('Address', 'Park Road')
  fill('Designation on Exit', 'Designer')
  fill('Last drawn salary', '2000')
  fill('Exit date', '2026-05-01')
  click('Save employment')
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({
      company: 'Studio',
      lastWorkingDay: '2026-05-01',
      workLocation: 'London',
      currentEmployer: false,
    }),
  )
  click('Add employment details')
  expect(screen.getByLabelText<HTMLInputElement>('Company').value).toBe('')
})

test('library filters related cards and conceals private fields again after navigation', () => {
  const cards = ['id', 'pay', 'work', 'other'].map((id) => ({ ...card, id, title: id + ' entry' }))
  render(<InformationPage search="" cards={cards} profileName="Example" onNotify={vi.fn()} />)
  click('Documents')
  expect(screen.getByText('No matching information')).toBeTruthy()
  click('Clear filters')
  fill('Search information', 'id entry')
  click('id entry')
  expect(screen.queryByText('4321')).toBeNull()
  fireEvent.click(screen.getByLabelText('Reveal Access code'))
  expect(screen.getByText('4321')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Hide Access code'))
  click('Back to library')
  click('id entry')
  expect(screen.queryByText('4321')).toBeNull()
})

test('missing set answers validate, survive a failed save, and can be retried', async () => {
  const save = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(undefined)
  const edit = vi.fn()
  const form = {
    id: 'set',
    name: 'Guest',
    fieldIds: ['name', 'email', 'removed'],
    customFields: [],
  }
  render(
    <SmartForms
      forms={[form]}
      initialId="set"
      cards={[card]}
      fields={card.fields}
      onUse={vi.fn()}
      onChange={vi.fn()}
      onClose={vi.fn()}
      onEdit={edit}
      onDelete={vi.fn()}
      onCopy={vi.fn()}
      onSaveAnswer={save}
    />,
  )
  click('Edit set')
  expect(edit).toHaveBeenCalledWith(form)
  click('Add email')
  click('Save to vault')
  expect(save).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'guest@example.test' },
  })
  click('Save to vault')
  await screen.findByText(/Could not save/)
  click('Save to vault')
  await waitFor(() => expect(screen.queryByText('Save to vault')).toBeNull())
  expect(save).toHaveBeenLastCalledWith({ ...email, value: 'guest@example.test' })
  click('Review answers')
  expect(screen.getByText('Copy 1 answer')).toBeTruthy()
})

function review() {
  const copy = vi.fn()
  render(
    <ReviewAnswers
      title="Guest"
      fields={[nameField, privateField]}
      onBack={vi.fn()}
      onCopy={copy}
    />,
  )
  return copy
}

test('reset excludes private answers before copying or sharing without Web Share', () => {
  const copy = review()
  click('Access code')
  expect(screen.getByText('Copy 2 answers')).toBeTruthy()
  click('Reset')
  click('Copy 1 answer')
  click('With labels')
  expect(copy).toHaveBeenCalledWith([nameField], true)
  fireEvent.click(screen.getByLabelText('Share selected details'))
  click('Copy selected text')
  expect(copy).toHaveBeenCalledTimes(2)
})

test('sharing requires confirmation of private data and supports retry', async () => {
  const share = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { share })
  review()
  click('Access code')
  fireEvent.click(screen.getByLabelText('Share selected details'))
  expect(share).not.toHaveBeenCalled()
  click('Include and continue')
  click('Choose where to share')
  await screen.findByText(/Sharing is unavailable/)
  click('Choose where to share')
  await waitFor(() => expect(screen.queryByText('Choose where to share')).toBeNull())
  expect(share).toHaveBeenCalledWith({ text: 'Full name: Example\nAccess code: 4321' })
})
