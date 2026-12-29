import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Page } from '@playwright/test'
import { preview } from 'vite'
import { test, expect, button, tap } from './fixtures'
import { createVault, enterPassword, fillField, home, settings } from './flows/vault'

const ready = (page: Page) =>
  expect(page.getByText(/^Ready offline\./)).toBeVisible({ timeout: 30000 })

async function serve() {
  // Keep the service worker and cache logic real. Only the origin simulates an outage.
  const build = await readFile('dist/offline-assets.js', 'utf8')
  const state = { scannerAvailable: true, incompleteUpdate: false }
  const server = await preview({
    configFile: false,
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0, open: false },
    plugins: [
      {
        name: 'release-fixture',
        configurePreviewServer(server) {
          server.middlewares.use((req, res, next) => {
            if (!state.scannerAvailable && req.url?.endsWith('.traineddata.gz')) {
              res.statusCode = 503
              return res.end()
            }
            if (state.incompleteUpdate && req.url === '/offline-assets.js') {
              res.setHeader('Content-Type', 'application/javascript')
              return res.end(
                build +
                  "\nself.offlineBuild.id='interrupted';self.offlineBuild.files.push('missing.js');",
              )
            }
            if (req.url === '/missing.js') {
              res.statusCode = 503
              return res.end()
            }
            next()
          })
        },
      },
    ],
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Expected a TCP port')
  return { url: 'http://127.0.0.1:' + address.port, state, close: () => server.close() }
}

test('P01 @critical full browser restart, unlock, edit and restart with the origin stopped', async () => {
  test.setTimeout(120_000)
  const directory = await mkdtemp(join(tmpdir(), 'pocket-vault-e2e-'))
  const server = await serve()
  const launch = () =>
    chromium.launchPersistentContext(directory, {
      viewport: { width: 390, height: 844 },
      baseURL: server.url,
      reducedMotion: 'reduce',
    })
  try {
    try {
      const online = await launch()
      try {
        const page = online.pages()[0]
        await createVault(page)
        await settings(page, 'App')
        await ready(page)
      } finally {
        await online.close()
      }
    } finally {
      await server.close()
    }
    for (const visit of ['write', 'read']) {
      const offline = await launch()
      try {
        const page = offline.pages()[0]
        const response = await page.goto('/')
        expect(response?.fromServiceWorker()).toBe(true)
        await expect(button(page, 'Unlock vault')).toBeVisible()
        await expect(page.getByText('Offline office')).toHaveCount(0)
        await enterPassword(page)
        await tap(page, 'Open Career')
        if (visit === 'write') {
          await fillField(page, 'Company', 'Offline office')
          await expect(page.locator('[data-save-state]')).toHaveAttribute(
            'data-save-state',
            'saved',
          )
        } else await expect(button(page, 'Company Offline office')).toBeVisible()
      } finally {
        await offline.close()
      }
    }
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 3 })
  }
})

test('P02 interrupted scanner download does not block the wallet and can resume', async ({
  page,
}) => {
  const server = await serve()
  try {
    server.state.scannerAvailable = false
    await createVault(page, 'Sample', [], server.url)
    await settings(page, 'App')
    await expect(page.getByText(/Reconnect and reopen to finish/)).toBeVisible({ timeout: 30000 })
    server.state.scannerAvailable = true
    await page.reload()
    await enterPassword(page)
    await settings(page, 'App')
    await ready(page)
  } finally {
    await server.close()
  }
})

test('P03 failed service worker install preserves the active shell and refresh preserves data', async ({
  page,
  context,
}) => {
  const server = await serve()
  try {
    await createVault(page, 'Sample', [], server.url)
    await tap(page, 'Open Career')
    await fillField(page, 'Company', 'Before update')
    await expect(page.locator('[data-save-state]')).toHaveAttribute('data-save-state', 'saved')
    await page.reload()
    await enterPassword(page)
    await settings(page, 'App')
    await ready(page)
    server.state.incompleteUpdate = true
    const result = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      const installed = new Promise<string>((resolve) =>
        registration.addEventListener(
          'updatefound',
          () => {
            const next = registration.installing!
            next.onstatechange = () => {
              if (['activated', 'redundant'].includes(next.state)) resolve(next.state)
            }
          },
          { once: true },
        ),
      )
      await registration.update()
      return installed
    })
    expect(result).toBe('redundant')
    await context.setOffline(true)
    await page.reload()
    await enterPassword(page)
    await home(page)
    await context.setOffline(false)
    server.state.incompleteUpdate = false
    await page.goto(server.url + '/refresh.html')
    await enterPassword(page)
    await tap(page, 'Open Career')
    await expect(button(page, 'Company Before update')).toBeVisible()
  } finally {
    await server.close()
  }
})
