import assert from 'node:assert/strict'
import { test } from 'vitest'
import { publicPage, supportFiles } from '../../scripts/publicSupport.ts'
import { articleIds, articles, emailLink, emailPending, supportEmail, topics } from './content.ts'

test('public help and policy documents can be read without loading the vault', () => {
  for (const id of articleIds) {
    const html = publicPage(id)
    assert.ok(supportFiles.includes(id + '.html'))
    assert.ok(html.includes('<h1>' + articles[id].title.replaceAll('&', '&amp;') + '</h1>'))
    assert.doesNotMatch(html, /<script|<iframe|<form|<link (?!rel="canonical")|<img |http:\/\//i)
    for (const page of articleIds) assert.ok(html.includes(`href="${page}.html"`))
  }
  assert.match(publicPage('privacy'), /Privacy Policy/)
  assert.match(publicPage('delete-data'), /Delete one profile/)
  assert.match(publicPage('delete-data'), /Delete linked card/)
  assert.match(publicPage('delete-data'), /Erase all profiles on this device/)
})

test('contact links include only a fixed topic and never address the placeholder', () => {
  const html = publicPage('contact')
  for (const topic of topics) {
    const href = emailLink(topic)
    const url = new URL(href)
    assert.equal(url.protocol, 'mailto:')
    assert.equal(url.pathname, emailPending ? '' : supportEmail)
    assert.deepEqual([...url.searchParams], [['subject', 'Pocket Vault — ' + topic]])
    assert.ok(html.includes(href))
  }
  assert.doesNotMatch(html, /href="mailto:[^"?]*\.example/i)
})
