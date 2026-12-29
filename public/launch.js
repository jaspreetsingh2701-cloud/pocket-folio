// Installed apps already have a platform launch screen.
if (
  matchMedia('(display-mode: standalone)').matches ||
  navigator.standalone ||
  window.Capacitor?.isNativePlatform?.()
) {
  document.documentElement.dataset.platformLaunch = 'true'
}
// Match the saved theme before the first paint, even when the app bundle is still loading.
try {
  const theme = localStorage.getItem('pocket-folio-theme')
  if (
    theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  ) {
    document.documentElement.dataset.launchTheme = 'dark'
    document.querySelector('meta[name="theme-color"]').content = '#211816'
  }
  if (JSON.parse(localStorage.getItem('pocket-folio-preferences'))?.reduceMotion === true) {
    document.documentElement.dataset.launchMotion = 'reduced'
  }
} catch {
  // Storage can be unavailable before the vault opens.
}
