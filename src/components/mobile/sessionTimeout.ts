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

const activityKey = (id: string) => 'pocket-folio-activity:' + id

// Background tabs may be discarded without running their inactivity timer.
export function recordTabActivity(id: string, time: number) {
  try {
    sessionStorage.setItem(activityKey(id), String(time))
  } catch {
    // Without a timestamp an expiring session requires a password on reload.
  }
}

export function resumeActivityTime(id: string) {
  const minutes = readAutoLockMinutes()
  if (!minutes) return Date.now()
  try {
    const last = Number(sessionStorage.getItem(activityKey(id)))
    const elapsed = Date.now() - last
    return last > 0 && elapsed >= 0 && elapsed < minutes * 60_000 ? last : undefined
  } catch {
    return undefined
  }
}
