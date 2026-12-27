import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  calendarFile,
  calendarUrl,
  conflicts,
  isDue,
  isLocation,
  localTime,
  mapsUrl,
  sharedPlace,
} from './schedule.ts'
import { createCard, library, upgradeTemplate } from './cardTemplates.ts'
import { packProfiles, unpackProfiles } from './vaultProfiles.ts'
import {
  timelineNote,
  validateDetail,
  checkTimelineChange,
  detailRows,
  moveDetailRow,
} from './timeline.ts'
import { saveEncryptedAppData } from './mobileDatabase.js'

const appointment = {
  id: 'checkup',
  title: 'Clinic, follow-up',
  kind: 'Appointment',
  location: 'Main St; office 2',
  startsAt: Date.parse('2027-06-15T10:30:00Z'),
  duration: 30,
  alertMinutes: 10,
  cardId: 'private-vault-id',
}
test('calendar drafts use UTC times and send only the selected event details', () => {
  const item = { ...appointment, title: 'Check & confirm #1', location: 'Clinic + pharmacy' }
  const google = new URL(calendarUrl(item, 'google'))
  const outlook = new URL(calendarUrl(item, 'outlook'))
  assert.equal(google.hostname, 'calendar.google.com')
  assert.equal(google.searchParams.get('text'), item.title)
  assert.equal(google.searchParams.get('dates'), '20270615T103000Z/20270615T110000Z')
  assert.equal(outlook.hostname, 'outlook.live.com')
  assert.equal(outlook.searchParams.get('subject'), item.title)
  assert.equal(Date.parse(outlook.searchParams.get('startdt')), item.startsAt)
  assert.equal(Date.parse(outlook.searchParams.get('enddt')), item.startsAt + 30 * 60000)
  for (const url of [google, outlook]) {
    assert.equal(url.searchParams.get('location'), item.location)
    assert.ok(!url.href.includes(item.cardId))
  }
})

test('Maps selection accepts a shared pin but does not paste unrelated clipboard content', () => {
  const link = 'https://maps.app.goo.gl/testPin'
  assert.equal(sharedPlace('Main clinic\n' + link, true), link)
  assert.equal(sharedPlace('private text', true), '')
  assert.equal(sharedPlace('https://maps.app.goo.gl.other.example/test', true), '')
  assert.equal(sharedPlace('123 High Street'), '123 High Street')
  assert.equal(sharedPlace('A'.repeat(501)), '')
})

const minute = 60000
test('alerts only appear during their reminder window and conflicts ignore adjacent slots and self', () => {
  const t = appointment.startsAt
  assert.equal(isDue(appointment, t - 11 * minute), false)
  assert.equal(isDue(appointment, t - 10 * minute), true)
  assert.equal(isDue(appointment, t + 30 * minute), false)
  assert.equal(conflicts([appointment], appointment).length, 0)
  const second = { ...appointment, id: 'followup', startsAt: t + 30 * minute }
  assert.equal(conflicts([appointment], second).length, 0)
  assert.equal(conflicts([appointment], { ...second, startsAt: t + 29 * minute }).length, 1)
  assert.equal(Date.parse(localTime(t)), t)
})

test('calendar export limits data, escapes untrusted text, folds Unicode and includes a display alarm', () => {
  const file = calendarFile({
    ...appointment,
    location: appointment.location + '\nEND:VEVENT\n' + '日'.repeat(42),
  })
  assert.ok(file.includes('SUMMARY:Clinic\\, follow-up\r\n'))
  assert.ok(file.includes('LOCATION:Main St\\; office 2\\nEND:VEVENT\\n'))
  assert.ok(file.includes('DTSTART:20270615T103000Z\r\nDTEND:20270615T110000Z'))
  assert.ok(file.includes('TRIGGER:-PT10M'))
  assert.equal(file.split('\r\n').filter((line) => line === 'END:VEVENT').length, 1)
  assert.ok(file.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75))
  assert.ok(!file.includes(appointment.cardId))
  assert.ok(file.replaceAll('\r\n ', '').includes('日'.repeat(42)))
})

test('Maps links support shared pins and exclude sensitive and email fields', () => {
  const pin = 'https://maps.app.goo.gl/example'
  assert.equal(mapsUrl(pin), pin)
  assert.equal(isLocation({ label: 'Work location', value: pin }), true)
  assert.equal(isLocation({ label: 'Email address', value: 'example@example.com' }), false)
  assert.equal(isLocation({ label: 'Address', value: pin, sensitive: true }), false)
  assert.equal(new URL(mapsUrl('https://maps.app.goo.gl.example.org/')).hostname, 'www.google.com')
})

test('Maps receives only a single encoded destination', () => {
  const url = new URL(mapsUrl('Clinic & Lab #2?&key=private'))
  assert.equal(url.origin, 'https://www.google.com')
  assert.deepEqual(
    [...url.searchParams],
    [
      ['api', '1'],
      ['query', 'Clinic & Lab #2?&key=private'],
    ],
  )
})

test('schedule belongs to one profile and old profiles without events still load', () => {
  const first = { id: '1', profileName: 'One', wallets: [], forms: [], categories: [] }
  const second = { ...first, id: '2', profileName: 'Two', schedule: [appointment] }
  const [a, b] = unpackProfiles(packProfiles(first, [second]))
  assert.equal(a.schedule, undefined)
  assert.deepEqual(b.schedule, [appointment])
})

test('malformed schedule entries fail validation before persistence', async () => {
  const data = packProfiles(
    {
      id: '1',
      profileName: 'One',
      wallets: [],
      forms: [],
      categories: [],
      schedule: [{ ...appointment, duration: -10 }],
    },
    [],
  )
  await assert.rejects(
    saveEncryptedAppData(data, {
      isUnlocked: true,
      vaultId: 'test',
      getDataKey() {
        return {}
      },
    }),
    /Invalid vault data/,
  )
})

function job(title, start, end = '') {
  return {
    id: title,
    title,
    fields: [
      { id: 'start', label: 'Joining date', value: start },
      { id: 'end', label: 'End date', value: end },
    ],
  }
}
test('timeline counts uncovered calendar days across leap day and nested employers', () => {
  const previous = job('Previous', '2020-01-01', '2024-02-27')
  const current = { ...job('Current', '2024-03-01'), subcards: [previous] }
  assert.match(timelineNote(current, [current]).message, /2 days/)
  assert.equal(
    checkTimelineChange(current, [current], { ...current.fields[0], value: '2024-02-28' }),
    undefined,
  )
  assert.match(
    checkTimelineChange(current, [current], { ...current.fields[0], value: '2024-02-27' }),
    /overlap/,
  )
  assert.equal(timelineNote(previous, [current]).kind, 'gap')
})

test('date checks work in both directions and percentage limits include decimals', () => {
  const fields = job('Company', '2024-01-02', '2024-01-01').fields
  for (const field of fields) assert.match(validateDetail(fields, field), /earlier/)
  for (const value of ['0', '95.5', '100'])
    assert.equal(validateDetail([], { label: 'Percentage', value }), '')
  for (const value of ['-1', '101', 'abc'])
    assert.match(validateDetail([], { label: 'Percentage', value }), /100/)
})
test('older employment cards retain edits and exit dates and only receive missing fields once', () => {
  const older = job('Previous', '2020-01-01', '2024-02-27')
  older.fields[1].label = 'Exit date'
  older.fields.push({ id: 'company', label: 'Company', value: 'Previous' })
  const updated = upgradeTemplate(older)
  assert.deepEqual(
    updated.fields.find((f) => f.id === 'company'),
    older.fields[2],
  )
  assert.equal(
    updated.fields.some((f) => f.label === 'End date'),
    false,
  )
  assert.deepEqual(updated.fields.find((f) => f.label === 'Work mode').options, [
    'Onsite',
    'Remote',
    'Hybrid',
  ])
  updated.fields = updated.fields.filter((f) => f.label !== 'HR contact')
  assert.deepEqual(upgradeTemplate(updated), updated)
})
test('both education templates include the full course fields', () => {
  for (const title of ['School', 'College']) {
    const card = createCard(
      library.find((t) => t.title === title),
      'Test',
    )
    for (const label of ['Start date', 'End date', 'Course type', 'Major', 'Percentage'])
      assert.ok(card.fields.some((f) => f.label === label))
  }
})

test('older Career and related cards display dates together without rewriting their fields', () => {
  const company = { id: 'company', label: 'Company', value: 'Test' }
  const [start, end] = job('Parent', '2022-09-01', '2024-01-01').fields
  const phone = { id: 'phone', label: 'HR contact', value: '123' }
  const older = upgradeTemplate({ id: 'old', title: 'Career', fields: [company, start, phone] })
  const saved = structuredClone(older.fields)
  const rows = detailRows(older.fields)
  assert.equal(rows[1][0].id, start.id)
  assert.equal(rows[1][1].label, 'End date')
  assert.deepEqual(older.fields, saved)
  for (const label of ['Exit date', 'Last working day', 'End date']) {
    const finish = { ...end, label }
    const fields = [company, start, phone, finish]
    assert.deepEqual(detailRows(fields), [[company], [start, finish], [phone]])
    assert.deepEqual(moveDetailRow(fields, finish.id, 1), [company, phone, start, finish])
    assert.deepEqual(moveDetailRow(fields, start.id, -1), [start, finish, company, phone])
  }
})

test('education dates are paired and ambiguous or incomplete periods stay independent', () => {
  const start = { id: 'a', label: 'Start date', value: '2025-03-01' }
  const end = { id: 'b', label: 'End date', value: '' }
  const course = { id: 'c', label: 'Course type', value: 'Diploma' }
  assert.deepEqual(detailRows([start, course, end]), [[start, end], [course]])
  for (const fields of [
    [start, course],
    [course, end],
    [start, course, { ...end, section: 'Other' }],
    [start, end, { ...end, id: 'd' }],
  ]) {
    assert.deepEqual(
      detailRows(fields),
      fields.map((field) => [field]),
    )
  }
})
