import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const source = readFileSync('public/pocket-folio-icon.svg', 'utf8')
const android = 'android/app/src/main/res/'
const sand = '#fcf1e5'

function render(file, width, height, size, background = 'none', round = false) {
  const icon = source.replace(
    'width="512" height="512"',
    `width="${size}" height="${size}" x="${(width - size) / 2}" y="${(height - size) / 2}"`,
  )
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" rx="${round ? width / 2 : 0}" fill="${background}"/>
    ${icon}</svg>`
  writeFileSync(file, new Resvg(svg).render().asPng())
}

for (const size of [192, 512]) render(`public/pocket-${size}.png`, size, size, size)
render('public/pocket-maskable.png', 512, 512, 352, sand)
render('public/apple-touch-icon.png', 180, 180, 180, '#703217')
render(android + 'drawable/splash.png', 480, 320, 92, sand)

const densities = { m: 1, h: 1.5, xh: 2, xxh: 3, xxxh: 4 }
for (const [density, scale] of Object.entries(densities)) {
  const suffix = density + 'dpi'
  const base = android + 'mipmap-' + suffix + '/ic_launcher'
  const launcher = 48 * scale
  const adaptive = 108 * scale
  render(base + '.png', launcher, launcher, launcher)
  render(base + '_round.png', launcher, launcher, 34 * scale, sand, true)
  render(base + '_foreground.png', adaptive, adaptive, 56 * scale)
  render(
    android + 'drawable-land-' + suffix + '/splash.png',
    800 * scale,
    480 * scale,
    92 * scale,
    sand,
  )
  render(
    android + 'drawable-port-' + suffix + '/splash.png',
    480 * scale,
    800 * scale,
    92 * scale,
    sand,
  )
}
