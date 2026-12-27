import assert from 'node:assert/strict'
import { test } from 'vitest'
import { checkDetails, prepareDetails, reviewLines, suggestKind } from './quickDetails.ts'

test('Quick save suggests familiar formats locally and leaves ambiguous data alone', () => {
  for (const [value, kind] of [
    ['+1 (202) 555-0142', 'Phone'],
    ['9876543210', 'Phone'],
    [' Dr. Meera Rao ', 'Name'],
    ['hello@example.org', 'Email'],
    ['https://example.org', 'Website'],
    ['https://example.org/@sam.co', 'Website'],
    ['42 Maple Street', 'Address'],
    ['2027-01-09', 'Note'],
    ['001238', 'Note'],
    ['1234567890123456', 'Note'],
    ['Reception\n+1 202 555 0142', 'Note'],
    ['', 'Note'],
  ])
    assert.equal(suggestKind(value), kind, value)
})

test('Review ignores empty lines and keeps separate corrections for repeated text', () => {
  const rows = reviewLines('Desk A\r\n \nDesk A\r Desk B ')
  assert.equal(rows.length, 3)
  rows[1] = { ...rows[1], kind: 'Other', name: 'Meeting point' }
  const revised = reviewLines('Desk B\nDesk A\nDesk A\nDesk C', rows)
  assert.deepEqual(revised.slice(0, 3), [rows[2], rows[0], rows[1]])
  assert.equal(revised[3].kind, 'Note')
})

test('A private batch numbers duplicate names without modifying existing details', () => {
  const existing = Object.freeze([Object.freeze({ label: ' NoTE ', value: 'First' })])
  const draft = reviewLines('A\nB\nC')
  draft[2] = { ...draft[2], kind: 'Other', name: ' Room ' }
  const details = prepareDetails(draft, existing, true)
  assert.deepEqual(
    details.map((d) => d.label),
    ['Note 2', 'Note 3', 'Room'],
  )
  assert.ok(details.every((d) => d.sensitive))
  assert.equal(existing[0].value, 'First')
})

test('A bad correction identifies its row before publishing any part of a batch', () => {
  const draft = reviewLines('Dr Maya Chen\nReception\n42 Maple Street')
  draft[1].kind = 'Email'
  const issue = checkDetails(prepareDetails(draft, [], false), [])
  assert.equal(issue.index, 1)
  assert.match(issue.error, /email/i)
  draft[1].value = 'desk@example.org'
  assert.equal(checkDetails(prepareDetails(draft, [], false), []), undefined)
})
