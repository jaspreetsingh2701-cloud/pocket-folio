import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import process from 'node:process'

const read = (path) => readFileSync(path, 'utf8')

// V8 determines the executable line set, including modules no test imported.
// Browser statement hits can cover a line once, never increase the denominator.
function webLines() {
  const files = new Map()
  for (const record of read('coverage/unit/lcov.info').split('end_of_record')) {
    const path = record.match(/^SF:(.+)$/m)?.[1].replaceAll('\\', '/')
    if (!path) continue
    const lines = new Map()
    for (const [, line, count] of record.matchAll(/^DA:(\d+),(\d+)/gm)) {
      lines.set(Number(line), Number(count) > 0)
    }
    files.set(path, lines)
  }
  if (!files.size) throw Error('Missing Vitest executable lines')
  let matched = 0
  for (const file of readdirSync('coverage/browser').filter(
    (name) => !name.startsWith('.') && name.endsWith('.json'),
  )) {
    for (const [path, hits] of Object.entries(JSON.parse(read('coverage/browser/' + file)))) {
      const lines = files.get(path)
      for (const line of hits) {
        if (!lines?.has(line)) continue
        lines.set(line, true)
        matched++
      }
    }
  }
  if (!matched) throw Error('No browser hits matched the V8 source paths')
  const lcov = []
  for (const [path, lines] of files) {
    lcov.push('TN:', 'SF:' + path)
    for (const [number, covered] of lines) lcov.push('DA:' + number + ',' + Number(covered))
    lcov.push(
      'LF:' + lines.size,
      'LH:' + Array.from(lines.values()).filter(Boolean).length,
      'end_of_record',
    )
  }
  writeFileSync('coverage/lcov.info', lcov.join('\n') + '\n')
  return files
}

function changedLines(base) {
  const diff = execFileSync(
    'git',
    [
      'diff',
      '--no-renames',
      '--unified=0',
      base + '...HEAD',
      '--',
      'src',
      'android/app/src/main/java',
    ],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  const changes = new Map()
  let lines
  for (const row of diff.split('\n')) {
    if (row.startsWith('+++ b/')) {
      lines = new Set()
      changes.set(row.slice(6), lines)
    }
    const match = row.match(/^@@ -[\d,]+ \+(\d+)(?:,(\d+))? @@/)
    if (!match || !lines) continue
    const start = Number(match[1]),
      count = Number(match[2] ?? 1)
    for (let i = start; i < start + count; i++) lines.add(i)
  }
  return changes
}

function androidLines() {
  const files = new Map()
  for (const [, name, body] of read('coverage/android/jacoco.xml').matchAll(
    /<sourcefile name="([^"]+)">([\s\S]*?)<\/sourcefile>/g,
  )) {
    const lines = new Map()
    for (const [, number, count] of body.matchAll(/<line nr="(\d+)" mi="\d+" ci="(\d+)"/g)) {
      lines.set(Number(number), Number(count) > 0)
    }
    files.set('android/app/src/main/java/com/pocketfolio/app/' + name, lines)
  }
  if (!files.size) throw Error('No app sources in JaCoCo report')
  return files
}

const groups = {
  core: (file) => file.startsWith('src/security/'),
  security: (file) =>
    file.startsWith('src/security/') ||
    /^(androidBiometrics|deviceUnlock|sessionTimeout|DeviceUnlockSettings|VaultAccess|PasswordInput|resetVault|sensitiveClipboard|useAnswerCopy)\./.test(
      basename(file),
    ),
  backup: (file) =>
    /^(BackupActions|BackupRecovery|MobileBackup|backupDelivery|backupReminder|mobileDatabase)\./.test(
      basename(file),
    ),
  logic: (file) => /\.(ts|js)$/.test(file) && file.startsWith('src/'),
  react: (file) => file.endsWith('.tsx'),
  android: (file) => file.endsWith('.java'),
  overall: () => true,
}
const targets = {
  core: 100,
  security: 95,
  backup: 95,
  logic: 90,
  react: 80,
  android: 85,
  overall: 85,
  changed: 90,
}
const files = webLines()
const mobile = process.argv.includes('--android')
if (mobile) for (const [file, lines] of androidLines()) files.set(file, lines)
else delete groups.android
const base = process.env.COVERAGE_BASE
const changes = base ? changedLines(base) : null
if (changes) groups.changed = (file, line) => changes.get(file)?.has(line)

const failures = []
const report = [
  '## Executable line coverage',
  '',
  '| Area | Covered | Lines | Actual | Goal |',
  '|---|---:|---:|---:|---:|',
]
const results = {}
for (const [name, include] of Object.entries(groups)) {
  const hits = []
  for (const [file, lines] of files)
    for (const [number, hit] of lines) if (include(file, number)) hits.push(hit)
  if (!hits.length) {
    if (name === 'changed') continue
    throw Error('No lines measured for ' + name)
  }
  const covered = hits.filter(Boolean).length
  const percent = Math.floor((10000 * covered) / hits.length) / 100
  const goal = targets[name]
  results[name] = { covered, total: hits.length, percent, goal }
  if (percent < goal) failures.push(name + ' ' + percent + '% < ' + goal + '%')
  report.push(
    '| ' + [name, covered, hits.length, percent + '%', targets[name] + '%'].join(' | ') + ' |',
  )
}
if (failures.length) {
  report.push('', 'Below target: ' + failures.join(', '))
  process.exitCode = 1
}
const text = report.join('\n') + '\n'
process.stdout.write(text)
mkdirSync('coverage/report', { recursive: true })
writeFileSync('coverage/report/summary.md', text)
writeFileSync('coverage/report/results.json', JSON.stringify(results, null, 2))
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
