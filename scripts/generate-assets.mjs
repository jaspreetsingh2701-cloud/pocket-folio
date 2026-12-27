import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const android = 'android/app/src/main/res/'
const sand = '#fcf1e5'
const source = readFileSync(new URL('./wallet.png', import.meta.url))
const wallet = 'data:image/png;base64,' + source.toString('base64')
// Read the original PNG dimensions so the brass lock always stays circular.
const aspectRatio = source.readUInt32BE(16) / source.readUInt32BE(20)

function render(file, width, height, walletWidth, background = 'none', radius = 0) {
  const walletHeight = walletWidth / aspectRatio
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" rx="${radius}" fill="${background}"/>
    <image href="${wallet}" width="${walletWidth}" height="${walletHeight}"
      x="${(width - walletWidth) / 2}" y="${(height - walletHeight) / 2}"/>
  </svg>`
  writeFileSync(file, new Resvg(svg).render().asPng())
}

function launcher(file, size) {
  render(file, size, size, size * 0.87, sand, size * 0.223)
}

// The splash uses the card pattern at a larger scale. Keep the engraved lines fine.
const rosette = readFileSync('src/components/mobile/rosette.svg', 'utf8')
writeFileSync(
  'public/launch-rosette.svg',
  rosette.replace(/stroke-width="[^"]+"/, 'stroke-width=".24"'),
)

for (const size of [192, 512]) launcher(`public/pocket-vault-${size}.png`, size)
render('public/apple-touch-icon.png', 180, 180, 157, sand)
render('public/pocket-vault-maskable.png', 512, 512, 362, sand)
render('public/wallet.png', 720, Math.round(720 / aspectRatio), 720)
render(android + 'drawable/splash.png', 480, 320, 144, sand)

const densities = { m: 1, h: 1.5, xh: 2, xxh: 3, xxxh: 4 }
for (const [density, scale] of Object.entries(densities)) {
  const suffix = density + 'dpi'
  const base = android + 'mipmap-' + suffix + '/ic_launcher'
  const size = 48 * scale
  const adaptive = 108 * scale
  launcher(base + '.png', size)
  render(base + '_round.png', size, size, size * 0.74, sand, size / 2)
  // The Android launcher supplies the background and applies its own mask.
  render(base + '_foreground.png', adaptive, adaptive, 56 * scale)
  render(
    android + 'drawable-land-' + suffix + '/splash.png',
    800 * scale,
    480 * scale,
    180 * scale,
    sand,
  )
  render(
    android + 'drawable-port-' + suffix + '/splash.png',
    480 * scale,
    800 * scale,
    180 * scale,
    sand,
  )
}
