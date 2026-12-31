import { Capacitor, registerPlugin } from '@capacitor/core'

const nativePrint = registerPlugin<{ print(input: { html: string }): Promise<void> }>('VaultPrint')

// Only the visible document crosses the bridge. Masked values are never serialized.
export function printMarkup(content: HTMLElement) {
  const copy = content.cloneNode(true) as HTMLElement
  for (const img of copy.querySelectorAll('img')) {
    if (!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(img.src)) img.remove()
  }
  const direction = document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
  return `<!doctype html><html dir="${direction}"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
  <style>
  body{font:14px/1.5 sans-serif;color:#281f19;overflow-wrap:anywhere}
  header{display:flex;justify-content:space-between;border-bottom:2px solid #874626}
  h1,h2{margin:8px 0;break-after:avoid}
  .profile-preview-field{break-inside:avoid;border-bottom:1px solid #ddd;padding:8px 0}
  strong,small,img{display:block;white-space:pre-wrap;unicode-bidi:plaintext}
  img{max-width:100%;max-height:70vh;object-fit:contain}
  </style></head><body>${copy.outerHTML}</body></html>`
}

export async function printPreview(content: HTMLElement) {
  if (Capacitor.getPlatform() === 'android') {
    await nativePrint.print({ html: printMarkup(content) })
  } else window.print()
}
