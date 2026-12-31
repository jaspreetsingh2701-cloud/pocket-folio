import assert from 'node:assert/strict'
import { starterCards, createCard, library, reusableDetails } from './cardTemplates.ts'
import { suggestedSets, initialSets, toggleSetPin, homeSets, moveSet } from './walletSets.ts'
import { packProfiles, unpackProfiles, defaultCategories } from './vaultProfiles.ts'
import {
  normalizeWallets,
  keepRecoverableCards,
  restoreWallet,
  relatedCard,
} from './walletRecords.ts'
import { exportKey, exportSections, selectedSections } from './cardExport.ts'
import { scanExpiry, documentLabel, findDocumentMatch } from './scanDetails.ts'
import { updatedCardsSince } from './backupReminder.ts'
import { test } from 'vitest'
import {
  activeCards,
  changePin,
  limitPins,
  searchCards,
  daysUntil,
  cardCount,
  cardSummary,
  detailCount,
  displayValue,
  visibleFields,
} from './walletDisplay.ts'

test('related cards reuse the structure without copying private information or identity', () => {
  const parent = createCard(
    starterCards.find((item) => item.title === 'Career'),
    'Test',
  )
  parent.fields[0] = {
    ...parent.fields[0],
    value: 'Current employer',
    sensitive: true,
    favourite: true,
    expiresOn: '2029-01-01',
    attachments: [{ id: 'file' }],
    section: 'Company details',
  }
  const child = relatedCard(parent, 'Previous job', 'template')
  assert.equal(child.title, 'Previous job')
  assert.equal(child.templateName, 'Career')
  assert.notEqual(child.id, parent.id)
  assert.equal(child.fields.length, parent.fields.length)
  for (const [index, field] of child.fields.entries()) {
    const original = parent.fields[index]
    assert.notEqual(field.id, original.id)
    for (const key of ['label', 'type', 'sensitive', 'options', 'section'])
      assert.deepEqual(field[key], original[key])
    assert.equal(field.value, '')
    assert.ok(!field.attachments && !field.expiresOn && !field.favourite)
  }
  const blank = relatedCard(parent, 'Notes', 'blank')
  assert.deepEqual(blank.fields, [])
  assert.equal(blank.templateName, undefined)
  parent.subcards = [child, blank]
  assert.deepEqual(
    searchCards([parent], '')[0].sections.map(({ card }) => card.title),
    ['Career', 'Previous job', 'Notes'],
  )
})

test('starter choices create independent blank cards and one combined ID', () => {
  const cards = starterCards.map((item) => createCard(item, 'Test'))
  assert.deepEqual(
    activeCards(cards).map((card) => card.title),
    ['ID', 'Finance', 'Career', 'Vehicle', 'Home'],
  )
  assert.deepEqual(
    [...new Set(cards[0].fields.map((field) => field.section))],
    ['About me', 'Contact', 'Address', 'Identity'],
  )
  assert.ok(cards.flatMap((card) => card.fields).every((field) => field.value === ''))
  const copy = createCard(starterCards[0], 'Test')
  assert.notEqual(cards[0].id, copy.id)
  assert.notEqual(cards[0].fields[0].id, copy.fields[0].id)
  assert.deepEqual(
    initialSets(cards).map((item) => item.name),
    ['Personal details', 'Contact', 'Address', 'Identity'],
  )
  assert.deepEqual(initialSets([]), [])
  assert.deepEqual(
    initialSets([cards[1]]).map((item) => item.name),
    ['Bank details'],
  )
})

test('set suggestions point to real fields and skip archived cards', () => {
  const cards = library.map((item) => createCard(item, 'Test'))
  const sets = suggestedSets(cards, [])
  assert.ok(sets.find((set) => set.name === 'Hotel check-in'))
  assert.ok(
    sets.every((set) =>
      set.fieldIds.every((id) =>
        cards.some((card) => card.fields.some((field) => field.id === id)),
      ),
    ),
  )
  assert.deepEqual(suggestedSets([{ ...cards[0], archived: true }], []), [])
})

test('set pins are limited to four, can move, and retain edits across a profile switch', () => {
  const cards = starterCards.map((item) => createCard(item, 'One'))
  const forms = initialSets(cards)
  const extra = { id: 'custom', name: 'Extra', fieldIds: [], customFields: [] }
  forms.push(extra)
  assert.equal(toggleSetPin(forms, extra), forms)
  const moved = moveSet(forms, forms[1], -1)
  assert.equal(moved[0].id, forms[1].id)
  const updated = toggleSetPin(toggleSetPin(moved, forms[0]), extra)
  assert.equal(homeSets(updated).length, 4)
  const primary = {
    id: 'a',
    profileName: 'One',
    categories: defaultCategories,
    wallets: cards,
    forms: updated,
  }
  const second = {
    id: 'b',
    profileName: 'Two',
    categories: defaultCategories,
    wallets: [],
    forms: [],
  }
  const [current, other] = unpackProfiles(packProfiles(second, [primary]))
  assert.equal(current.profileName, 'Two')
  assert.deepEqual(current.wallets, [])
  assert.deepEqual(current.forms, [])
  assert.equal(other.forms[0].id, forms[1].id)
  assert.equal(homeSets(other.forms).at(-1).id, extra.id)
})

test('existing cards, custom sets and deliberately empty wallets survive upgrade', () => {
  const custom = { id: 'original', name: 'Existing', fieldIds: ['field'], customFields: [] }
  const legacy = {
    profileName: 'Test',
    wallets: [
      { id: 'pay', title: 'My pay', fields: [{ id: 'field', label: 'Example', value: 'kept' }] },
    ],
    forms: [custom],
  }
  const [current] = unpackProfiles(legacy)
  assert.equal(current.wallets[0].fields[0].value, 'kept')
  assert.deepEqual(current.forms[0], custom)
  const [blank] = unpackProfiles({ ...legacy, wallets: [], forms: [] })
  assert.deepEqual(blank.wallets, [])
})

test('suggest reuse for duplicate labels without offering passwords or the current field', () => {
  const card = {
    fields: [
      { id: '1', label: 'Email', value: 'test' },
      { id: '2', label: 'Email', value: 'test', type: 'password' },
      { id: '3', label: 'Email', value: 'other' },
    ],
  }
  assert.deepEqual(
    reusableDetails([card], ' EMAIL ', '3').map((match) => match.field.id),
    ['1'],
  )
})

test('card captions handle empty, single and multiple details', () => {
  assert.equal(detailCount(0), 'Ready to fill')
  assert.equal(detailCount(1), '1 detail')
  assert.equal(detailCount(2), '2 details')
  assert.equal(cardSummary({ fields: [], subcards: [{}] }), '1 linked card')
  assert.equal(cardSummary({ fields: [], subcards: [{}, {}] }), '2 linked cards')
})

test('card counts include subcards and respect conditional employment fields', () => {
  const member = { id: 'member-id', value: 'Example' }
  const fields = [{ id: 'has-uan', value: 'No' }, member]
  const card = { fields, subcards: [{ id: 'previous' }] }
  assert.deepEqual(visibleFields(fields), [fields[0]])
  assert.equal(cardCount(card), 2)
  fields[0].value = 'Yes'
  assert.deepEqual(visibleFields(fields), fields)
  assert.equal(cardCount(card), 3)
})

test('passwords stay masked until explicitly revealed, even without a sensitive flag', () => {
  const field = { type: 'password', value: 'test entry' }
  assert.equal(displayValue(field), '••••••')
  assert.equal(displayValue(field, true), field.value)
})

test('sensitive details show at most the last four characters and hide short entries', () => {
  const sensitive = (value) => displayValue({ value, sensitive: true })
  assert.equal(sensitive('ABCD 1234'), '•••• 1234')
  assert.equal(sensitive('1234'), '••••')
  assert.equal(sensitive('₹1,00,000'), '••••••')
  assert.equal(displayValue({ id: 'ctc', value: '100000', sensitive: true }), '••••••')
  assert.equal(sensitive(''), '—')
  assert.equal(displayValue({ value: 'Example' }), 'Example')
})

test('pin replacement respects the limit and leaves archived and deleted cards out of the wallet', () => {
  const cards = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({
    id,
    pinned: true,
    archived: i === 4,
    deletedAt: i === 5 ? '2026-12-01' : undefined,
  }))
  const limited = limitPins(cards)
  assert.deepEqual(
    activeCards(limited).map((c) => c.id),
    ['a', 'b', 'c', 'd'],
  )
  assert.equal(limited.filter((c) => c.pinned).length, 3)
  assert.equal(changePin(limited, 'd'), limited)
  assert.deepEqual(
    changePin(limited, 'd', 'a')
      .filter((c) => c.pinned)
      .map((c) => c.id),
    ['b', 'c', 'd'],
  )
  assert.equal(cards[3].pinned, true)
})
test('field matches keep the parent and subcard, without searching hidden values', () => {
  const salary = { id: 'ctc', label: 'CTC', value: '123456', sensitive: true }
  const child = { title: 'Northwind', fields: [salary] }
  const cards = [
    { title: 'Work', fields: [], subcards: [child] },
    { title: 'Travel', fields: [] },
  ]
  assert.equal(searchCards(cards, 'salary')[0].sections[0].card, child)
  assert.equal(searchCards(cards, 'northwind')[0].sections[0].fields[0], salary)
  assert.equal(searchCards(cards, '123456').length, 0)
  assert.equal(searchCards(cards, '').length, 2)
})
test('expiry dates use calendar days at the local date boundary', () => {
  const today = new Date(2026, 11, 31, 23, 59)
  assert.equal(daysUntil('2027-01-01', today), 1)
  assert.equal(daysUntil('2026-12-30', today), -1)
})

test('bin keeps attachments recoverable until the 30 day boundary', () => {
  const card = {
    id: 'doc',
    deletedAt: '2026-01-01T00:00:00Z',
    fields: [{ attachments: [{ name: 'proof.pdf' }] }],
  }
  const cards = [card, { id: 'live' }, { id: 'unknown', deletedAt: 'invalid' }]
  assert.equal(keepRecoverableCards(cards, Date.parse('2026-01-30T23:59:59Z')), cards)
  assert.deepEqual(keepRecoverableCards(cards, Date.parse('2026-01-31T00:00:00Z')), cards.slice(1))
  const restored = restoreWallet(card)
  assert.equal(restored.deletedAt, undefined)
  assert.deepEqual(activeCards([restored])[0].fields, card.fields)
})

test('editing a migrated job does not duplicate it on reopening the vault', () => {
  const work = {
    id: 'work',
    fields: [{ id: 'current' }],
    employmentHistory: [{ company: 'Office', joiningDate: '2020-04-01' }],
  }
  const [migrated] = normalizeWallets([work])
  migrated.subcards[1].fields[1].value = '2020-04-15'
  migrated.fields.push({ id: 'another' })
  assert.deepEqual(normalizeWallets([migrated]), [migrated])
})

test('export is scoped to the chosen card and never adds sibling records or unpicked fields', () => {
  const first = { id: 'company', label: 'Company', value: 'Current Ltd' }
  const old = { ...first, value: 'Previous Ltd' }
  const salary = { id: 'salary', label: 'Salary', value: 'private', sensitive: true }
  const work = {
    id: 'work',
    title: 'Employment',
    fields: [first, salary],
    employmentHistory: [old],
    subcards: [{ id: 'past', title: 'Previous', fields: [old] }],
  }
  const sections = exportSections([work])
  const selected = new Set([exportKey(sections[1], old)])
  const result = selectedSections(sections, selected, false)
  assert.equal(result.length, 1)
  assert.equal(result[0].id, 'past')
  assert.deepEqual(
    result[0].fields.map((f) => f.value),
    ['Previous Ltd'],
  )
  assert.equal(result[0].subcards, undefined)
  assert.equal(result[0].employmentHistory, undefined)
  assert.deepEqual(selectedSections(sections, new Set(), true), [])
})

test('export excludes files unless requested and retains privacy flags', () => {
  const attachments = [{ name: 'pay.pdf', mimeType: 'application/pdf' }]
  const answer = { id: 'a', label: 'Pay', value: '123456', sensitive: true, attachments }
  const file = { id: 'b', label: 'File', value: '', attachments }
  const [section] = exportSections([{ id: 'pay', title: 'Pay', fields: [answer, file] }])
  const selected = new Set(section.fields.map((field) => exportKey(section, field)))
  const text = selectedSections([section], selected, false)[0].fields
  assert.equal(text.length, 1)
  assert.equal(text[0].attachments, undefined)
  assert.equal(text[0].sensitive, true)
  const withFiles = selectedSections([section], selected, true)[0].fields
  assert.deepEqual(
    withFiles.map((field) => field.attachments),
    [attachments, attachments],
  )
  assert.equal(answer.attachments, attachments)
})

test('filtered exports skip hidden fields, deleted cards and nonmatching answers', () => {
  const fields = [
    { id: 'first', label: 'Name', value: 'Test' },
    { id: 'member-id', label: 'Member ID', value: 'hidden' },
    { id: 'phone', label: 'Mobile', value: '1234' },
  ]
  const card = { id: 'one', title: 'Example', fields }
  const cards = [card, { ...card, id: 'two', deletedAt: '2026-10-01' }]
  assert.deepEqual(
    exportSections(cards).map((group) => group.fields.length),
    [2],
  )
  assert.deepEqual(exportSections(cards, 'mobile')[0].fields, [fields[2]])
})

test('scan suggestions use labelled, unambiguous expiry dates', () => {
  assert.equal(scanExpiry('Date of birth 20 Jul 1991\nVALID UNTIL 21 JUL 2031'), '2031-07-21')
  assert.equal(scanExpiry('Expiry date: 2030-06-01'), '2030-06-01')
  assert.equal(scanExpiry('Expires: 02/03/2032'), '')
  assert.equal(scanExpiry('Valid till 31 Feb 2031'), '')
  assert.equal(scanExpiry('Issued on 21 July 2025'), '')
  assert.equal(documentLabel('Driving License'), 'Driving licence')
})

test('a matching document number takes precedence over a shared label', () => {
  const saved = [
    { label: 'Driving licence', value: '111222' },
    { label: 'Licence', value: 'TEST-1234' },
  ]
  assert.equal(
    findDocumentMatch(
      saved,
      'Driving licence',
      'Licence number: TEST 1234\nValid until 21 JUL 2031',
    ),
    saved[1],
  )
  assert.equal(findDocumentMatch(saved, 'Insurance', 'unrelated'), undefined)
})

test('backup reminder counts each edited card once including nested changes', () => {
  const updatedAt = '2026-02-01'
  const cards = [
    { fields: [], subcards: [{ fields: [{ updatedAt }, { updatedAt }] }] },
    { fields: [], updatedAt: '2025-10-01' },
  ]
  assert.equal(updatedCardsSince(cards, '2026-01-01'), 1)
  assert.equal(updatedCardsSince(cards, '2026-02-01'), 0)
})
