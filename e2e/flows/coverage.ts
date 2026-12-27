import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BrowserContext, TestInfo } from '@playwright/test'
import type { FileCoverageData } from 'istanbul-lib-coverage'

type Hits = Record<string, number[]>

// Keep only counters. No DOM, credentials, entered values or network traces.
export async function collectLines(context: BrowserContext, info: TestInfo) {
  const lines = new Map<string, Set<number>>()
  function collect(snapshot: Hits) {
    for (const [file, hits] of Object.entries(snapshot)) {
      const seen = lines.get(file) ?? new Set<number>()
      for (const line of hits) seen.add(line)
      lines.set(file, seen)
    }
  }
  await context.addInitScript(() => {
    // Carry only hit lines over same-tab reloads, including app-triggered resets.
    const marker = '__vault_test_lines__'
    let previous: Hits = {}
    try {
      previous = JSON.parse(sessionStorage.getItem(marker) ?? '{}')
    } catch {
      /* storage disabled */
    }
    const app = window as typeof window & {
      __coverage__?: Record<string, FileCoverageData>
      flushVaultLines: () => Hits
    }
    app.flushVaultLines = () => {
      const snapshot: Hits = { ...previous }
      for (const [file, counters] of Object.entries(app.__coverage__ ?? {})) {
        const hit = new Set(previous[file])
        for (const [id, count] of Object.entries(counters.s)) {
          if (count > 0) hit.add(counters.statementMap[id].start.line)
        }
        for (const [id, count] of Object.entries(counters.f)) {
          if (count > 0) hit.add(counters.fnMap[id].loc.start.line)
        }
        for (const [id, counts] of Object.entries(counters.b)) {
          counts.forEach((count, index) => {
            const line = counters.branchMap[id].locations[index]?.start.line
            if (count > 0 && line) hit.add(line)
          })
        }
        snapshot[file] = [...hit]
      }
      return snapshot
    }
    window.addEventListener('pagehide', () => {
      try {
        sessionStorage.setItem(marker, JSON.stringify(app.flushVaultLines()))
      } catch {
        /* storage disabled */
      }
    })
  })
  return async () => {
    for (const page of context.pages()) {
      if (!page.isClosed())
        collect(
          await page.evaluate(
            () =>
              (window as typeof window & { flushVaultLines?: () => Hits }).flushVaultLines?.() ??
              {},
          ),
        )
    }
    const output = Object.fromEntries(Array.from(lines, ([file, hits]) => [file, [...hits]]))
    await writeFile(join(info.project.outputDir, info.testId + '.json'), JSON.stringify(output))
  }
}
