import { test } from 'vitest'
import assert from 'node:assert/strict'
import { loadForms, loadProfileName, loadWallets, saveForms, saveProfileName, saveWallets } from './mobileStorage.js'

const starterWallets = [{ id: 'id', title: 'ID', owner: 'Sample', tone: 'sky', fields: [] }]
const validWallet = { id: 'work', title: 'Work', owner: 'Sample', tone: 'pink', fields: [{ id: 'company', label: 'Company', value: 'Example' }] }
const validForm = { id: 'form-1', name: 'KYC', fieldIds: ['company'], customFields: [] }

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null },
    setItem(key, value) { values.set(key, value) },
    values,
  }
}

test('loads valid saved wallets', () => {
  const storage = createStorage({ 'pocket-folio-cards-v2': JSON.stringify([validWallet]) })
  assert.deepEqual(loadWallets(storage, starterWallets), [validWallet])
})

test('uses starter wallets when saved JSON is malformed', () => {
  const storage = createStorage({ 'pocket-folio-cards-v2': '{broken' })
  assert.equal(loadWallets(storage, starterWallets), starterWallets)
})

test('rejects an invalid wallet collection instead of partially loading it', () => {
  const storage = createStorage({ 'pocket-folio-cards-v2': JSON.stringify([validWallet, { id: 'bad' }]) })
  assert.equal(loadWallets(storage, starterWallets), starterWallets)
})

test('loads valid saved form templates', () => {
  const storage = createStorage({ 'pocket-folio-forms-v1': JSON.stringify([validForm]) })
  assert.deepEqual(loadForms(storage), [validForm])
})

test('returns an empty form collection for invalid saved data', () => {
  const storage = createStorage({ 'pocket-folio-forms-v1': JSON.stringify([{ id: 'bad' }]) })
  assert.deepEqual(loadForms(storage), [])
})

test('persists valid wallets and forms', () => {
  const storage = createStorage()
  assert.equal(saveWallets(storage, [validWallet]), true)
  assert.equal(saveForms(storage, [validForm]), true)
  assert.deepEqual(JSON.parse(storage.values.get('pocket-folio-cards-v2')), [validWallet])
  assert.deepEqual(JSON.parse(storage.values.get('pocket-folio-forms-v1')), [validForm])
})

test('does not persist invalid collections', () => {
  const storage = createStorage()
  assert.equal(saveWallets(storage, [{ id: 'bad' }]), false)
  assert.equal(saveForms(storage, [{ id: 'bad' }]), false)
  assert.equal(storage.values.size, 0)
})

test('handles unavailable or throwing storage without crashing', () => {
  const throwingStorage = {
    getItem() { throw new Error('Storage blocked') },
    setItem() { throw new Error('Storage quota exceeded') },
  }
  assert.equal(loadWallets(throwingStorage, starterWallets), starterWallets)
  assert.deepEqual(loadForms(throwingStorage), [])
  assert.equal(saveWallets(throwingStorage, [validWallet]), false)
  assert.equal(saveForms(undefined, [validForm]), false)
})

test('loads and saves a trimmed profile name', () => {
  const storage = createStorage()
  assert.equal(loadProfileName(storage), '')
  assert.equal(saveProfileName(storage, '  Alex   Morgan  '), true)
  assert.equal(loadProfileName(storage), 'Alex Morgan')
})

test('rejects empty profile names and handles blocked storage', () => {
  const storage = createStorage()
  assert.equal(saveProfileName(storage, '   '), false)
  assert.equal(saveProfileName(undefined, 'Alex'), false)
  assert.equal(loadProfileName({ getItem() { throw new Error('blocked') } }), '')
})
