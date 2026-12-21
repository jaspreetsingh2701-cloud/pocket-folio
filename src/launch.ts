// Keep the first paint in place while the vault opens. Never make loading wait on animation.
export function finishLaunch() {
  const launch = document.getElementById('launch')
  if (!launch || launch.dataset.ready) return
  launch.dataset.ready = 'true'

  if (
    document.documentElement.dataset.platformLaunch ||
    document.documentElement.dataset.launchMotion === 'reduced' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !launch.animate
  ) {
    launch.remove()
    return
  }

  const fade = launch.animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: Math.max(0, 750 - performance.now()),
    duration: 160,
    easing: 'ease-out',
    fill: 'forwards',
  })
  fade.onfinish = fade.oncancel = () => launch.remove()
}
