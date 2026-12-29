export function isInstalledWebApp() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
  )
}

const preference = 'pocket-folio-auto-lock-minutes'
export const lockIntervals = [5, 10, 15, 30, 0]

export function readAutoLockMinutes() {
  try {
    const saved = localStorage.getItem(preference)
    return lockIntervals.find((minutes) => String(minutes) === saved) ?? 5
  } catch {
    return 5
  }
}

export function saveAutoLockMinutes(minutes: number) {
  try {
    localStorage.setItem(preference, String(minutes))
  } catch {
    // The in-memory preference still applies until reload.
  }
}

// Pre-hardening versions stored a refresh key and idle timestamp per vault.
// Remove all legacy entries without reading key material or disturbing other apps.
export function clearTabSessions() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('pocket-folio-session:') || key.startsWith('pocket-folio-activity:'))
        sessionStorage.removeItem(key)
    }
  } catch {
    // Vault access never depends on browser session storage.
  }
}
