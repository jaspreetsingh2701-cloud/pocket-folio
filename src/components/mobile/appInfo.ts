import { Capacitor, registerPlugin } from '@capacitor/core'
import { isInstalledWebApp } from './sessionTimeout'

interface AndroidInfo {
  version: string
  build: number
  updatedAt: number
  debug: boolean
  playStore: boolean
}

const android = registerPlugin<{ getInfo(): Promise<AndroidInfo> }>('AppInfo')
const environments = { development: 'Development', internal: 'Internal', production: 'Production' }

function formatDate(value: string | number) {
  return new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export async function readAppInfo() {
  const release = import.meta.env.VITE_APP_RELEASE
  const native = Capacitor.getPlatform() === 'android'
  const info = native ? await android.getInfo().catch(() => null) : null
  const platform = native ? 'Android' : isInstalledWebApp() ? 'Installed PWA' : 'Web browser'
  let environment = environments[release.channel]
  if (native && !info) environment = 'Unknown'
  if (info?.debug) environment = 'Debug'

  // Only these display rows can be copied. Do not include device IDs or vault state.
  const rows = {
    Version: info?.version ?? release.version,
    Build: String(info?.build ?? release.build),
    Platform: platform,
    Environment: environment,
    ...(info
      ? { 'Last updated': formatDate(info.updatedAt) }
      : { 'Built on': formatDate(release.builtAt) }),
  }
  return { rows, native, playStore: info?.playStore }
}

export async function checkWebUpdate(current = import.meta.env.VITE_APP_RELEASE) {
  const response = await fetch('/version.json', {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Release metadata unavailable')
  const next = await response.json()
  if (
    !Number.isSafeInteger(next?.build) ||
    next.build < 1 ||
    typeof next.id !== 'string' ||
    !next.id ||
    typeof next.version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(next.version) ||
    !Number.isFinite(Date.parse(next.builtAt))
  )
    throw new Error('Invalid release metadata')

  if (next.id === current.id) return 'Pocket Vault is up to date.'
  if (
    next.build < current.build ||
    (next.build === current.build && Date.parse(next.builtAt) < Date.parse(current.builtAt))
  ) {
    return 'The server has an older build. Check again later.'
  }
  const registration = await navigator.serviceWorker?.getRegistration('/')
  await registration?.update()
  return 'An update is available. Save your changes, then close and reopen Pocket Vault.'
}
