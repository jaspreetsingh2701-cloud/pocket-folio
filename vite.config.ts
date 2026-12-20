import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const buildId = Date.now().toString(36)

export default defineConfig({
  define: { 'import.meta.env.VITE_APP_BUILD': JSON.stringify(buildId) },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'pocket-folio-offline-assets',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        // Keep a network-only way into an installation with a stale cached home page.
        const index = bundle['index.html']
        if (index?.type === 'asset') {
          this.emitFile({ type: 'asset', fileName: 'refresh.html', source: index.source })
        }
        const files = Object.keys(bundle).filter(
          (file) => file.startsWith('assets/') && !file.endsWith('.map'),
        )
        const scanner = files.filter((file) =>
          /\/(?:ocr-|tesseract-core-|worker\.min-|readDocument-)/.test(file),
        )
        const manifest = {
          scanner,
          id: buildId,
          files: [
            'index.html',
            'manifest.webmanifest',
            'pocket-folio-icon.svg',
            ...files.filter((file) => !scanner.includes(file)),
          ],
        }
        this.emitFile({
          type: 'asset',
          fileName: 'offline-assets.js',
          source: `self.offlineBuild = ${JSON.stringify(manifest)};`,
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        // Tesseract resolves language files by name within the supplied directory.
        assetFileNames: (asset) =>
          asset.names.includes('eng.traineddata.gz')
            ? 'assets/ocr-[hash]/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
