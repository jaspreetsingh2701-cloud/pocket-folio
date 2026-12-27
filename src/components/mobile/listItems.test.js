import { test } from 'vitest'
import assert from 'node:assert/strict'
import { IDBFactory } from 'fake-indexeddb'
import { createVaultSetup, confirmVaultRecoveryKey } from '../../security/vaultLifecycle.js'
import {
  saveEncryptedAppData,
  loadEncryptedAppData,
  exportEncryptedBackup,
  restoreEncryptedBackup,
} from './mobileDatabase.js'
import {
  createList,
  parseItems,
  reorderItems,
  listCategories,
  groupItems,
  updateListItems,
  unassigned,
} from './listItems.ts'
import { searchCards, cardSummary } from './walletDisplay.ts'
import { exportSections } from './cardExport.ts'
import {
  moveDetail,
  recoverCard,
  recycleRelated,
  restoreField,
  restoreOrder,
} from './cardChanges.ts'

test('pasting trims blank lines, preserves duplicates and keeps checked items in place', () => {
  const items = parseItems('  Milk\r\nBread\n  \nCoffee\nMilk ')
  assert.deepEqual(
    items.map((i) => i.value),
    ['Milk', 'Bread', 'Coffee', 'Milk'],
  )
  assert.equal(new Set(items.map((i) => i.id)).size, 4)
  const list = createList('A', [])
  items[1].listItem.checked = true
  items[1].listItem.note = 'Whole grain'
  items[0].label = items[3].label = 'Dairy'
  const grouped = groupItems(items, true, listCategories([]))
  assert.deepEqual(
    grouped.map((group) => group.name),
    ['Dairy', unassigned],
  )
  assert.deepEqual(grouped[1].items, [items[1], items[2]])
  assert.deepEqual(groupItems(items, false, [])[0].items, items)
  const card = updateListItems(list, items)
  assert.equal(cardSummary(card), '1 of 4 checked')
  assert.deepEqual(searchCards([card], 'grain')[0].sections[0].fields, [items[1]])
  assert.equal(exportSections([card])[0].fields[1].value, 'Bread — Whole grain')
  assert.equal(
    updateListItems({ ...card, list: { ...card.list, grouped: true } }, items.slice(1, 3)).list
      .grouped,
    false,
  )
})

test('list metadata, custom icons, notes and order survive an encrypted backup round trip', async (t) => {
  globalThis.indexedDB = new IDBFactory()
  t.onTestFinished(() => {
    delete globalThis.indexedDB
  })
  const setup = await createVaultSetup('test-only-password-for-lists')
  const { vault, session } = await confirmVaultRecoveryKey(setup, setup.recoveryKey)
  const list = createList('A', [])
  const fields = parseItems('Travel charger\nNotebook')
  const category = { name: 'Electronics', icon: 'Work' }
  fields[0].label = category.name
  fields[0].listItem = { checked: true, note: 'USB-C' }
  const card = updateListItems(list, fields, category)
  card.list.grouped = true
  const data = { profileName: 'A', wallets: [card], forms: [] }
  await saveEncryptedAppData(data, session, vault)
  const backup = await exportEncryptedBackup(session)
  assert.ok(!backup.includes('Travel charger'))
  await saveEncryptedAppData({ ...data, wallets: [] }, session)
  await restoreEncryptedBackup(backup, session, vault.id)
  const [saved] = (await loadEncryptedAppData(session)).wallets
  assert.deepEqual(saved.list, card.list)
  assert.deepEqual(
    saved.fields.map(({ value, label, listItem }) => ({ value, label, listItem })),
    fields.map(({ value, label, listItem }) => ({ value, label, listItem })),
  )
  session.lock()
})

test('moving a detail preserves its identity, files and favourite flag, including across related cards', () => {
  const field = {
    id: 'f',
    label: 'Address',
    value: 'Main Street',
    favourite: true,
    attachments: [{ id: 'a' }],
  }
  const cards = [{ id: 'parent', fields: [field], subcards: [{ id: 'child', fields: [] }] }]
  const [next] = moveDetail(cards, 'parent', 'child', field, 'today')
  assert.deepEqual(next.fields, [])
  assert.deepEqual(next.subcards[0].fields, [{ ...field, section: undefined }])
  assert.equal(moveDetail(cards, 'parent', 'missing', field, 'today'), cards)
  assert.equal(restoreField(cards[0], field, 0), cards[0])
})
test('related cards return to the same position with employment links intact', () => {
  const record = { subcardId: 'first', company: 'Example' }
  const cards = [
    { id: 'parent', employmentHistory: [record], subcards: [{ id: 'first' }, { id: 'second' }] },
  ]
  const deleted = recycleRelated(cards, 'parent', 'first', 'today')
  assert.deepEqual(deleted[0].employmentHistory, [])
  assert.equal(deleted[0].subcards.length, 1)
  const [restored] = recoverCard(deleted, deleted[1])
  assert.deepEqual(restored.employmentHistory, [record])
  assert.deepEqual(
    restored.subcards.map((c) => c.id),
    ['first', 'second'],
  )
  assert.equal(restored.subcards[0].deletedAt, undefined)
  const [reunited] = recoverCard([{ ...deleted[0], deletedAt: 'today' }, deleted[1]], deleted[1])
  assert.equal(reunited.deletedAt, undefined)
  assert.equal(reunited.subcards[0].id, 'first')
})
test('undo order keeps subsequent edits and new cards', () => {
  const current = [{ id: 'b' }, { id: 'a', title: 'Renamed' }, { id: 'new' }]
  const result = restoreOrder(current, [{ id: 'a', pinned: true }, { id: 'b' }])
  assert.deepEqual(
    result.map((item) => item.id),
    ['a', 'b', 'new'],
  )
  assert.equal(result[0].title, 'Renamed')
  assert.ok(result[0].pinned)
})

test('reordering inside a category keeps unrelated slots, notes and completion intact', () => {
  const [milk, tea, curd] = parseItems('Milk\nTea\nCurd')
  milk.label = curd.label = 'Dairy'
  milk.listItem = { checked: true, note: 'Two' }
  const fields = [milk, tea, curd]
  const dairy = groupItems(fields, true, listCategories([]))[0].items
  assert.deepEqual(reorderItems(fields, dairy, milk.id, curd.id), [curd, tea, milk])
  assert.equal(reorderItems(fields, dairy, milk.id, tea.id), fields)
  assert.equal(reorderItems(fields, dairy, curd.id, curd.id), fields)
  assert.deepEqual(fields, [milk, tea, curd])
})
