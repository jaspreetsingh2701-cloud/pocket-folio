import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'

const readReport = (name) => JSON.parse(readFileSync('coverage/unit/' + name + '.json', 'utf8'))
const { total } = readReport('coverage-summary')
const { success, numPassedTests, numFailedTests } = readReport('tests')

if (!success || numFailedTests !== 0 || !numPassedTests || !total.lines.total) {
  throw Error('Only a successful Vitest run with measured coverage can update the badges.')
}

const lines = total.lines.pct
const color = lines >= 85 ? 'brightgreen' : lines >= 60 ? 'yellow' : 'orange'
const badges = [
  '<!-- coverage-badges:start -->',
  '![Unit line coverage](https://img.shields.io/badge/unit_lines-' + lines + '%25-' + color + ')',
  '![Vitest tests](https://img.shields.io/badge/Vitest-' + numPassedTests + '_passed-brightgreen)',
  '<!-- coverage-badges:end -->',
]

const readme = readFileSync('README.md', 'utf8')
const block = /<!-- coverage-badges:start -->[\s\S]*?<!-- coverage-badges:end -->/
if (!block.test(readme)) throw Error('Missing README coverage markers')
const updated = readme.replace(block, badges.join(readme.includes('\r\n') ? '\r\n' : '\n'))
if (updated !== readme) {
  if (process.argv.includes('--write')) writeFileSync('README.md', updated)
  else
    process.stdout.write(
      '::warning file=README.md::Run pnpm test:coverage to refresh the unit badges.\n',
    )
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = Object.entries(total)
    .filter(([, result]) => result.total > 0)
    .map(
      ([metric, result]) =>
        '| ' + metric + ' | ' + result.covered + ' / ' + result.total + ' | ' + result.pct + '% |',
    )
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [
      '## Vitest · ' + numPassedTests + ' tests passed',
      '',
      '| Unit and component coverage | Covered | Percentage |',
      '|---|---:|---:|',
      ...rows,
      '',
    ].join('\n'),
  )
}
