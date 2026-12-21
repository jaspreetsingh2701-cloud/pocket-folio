import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { publicSupport, supportFiles } from './scripts/publicSupport'

const buildId = Date.now().toString(36)

export default defineConfig({
  define: { 'import.meta.env.VITE_APP_BUILD': JSON.stringify(buildId) },
  plugins: [
    react(),
    tailwindcss(),
    publicSupport(),
    {
      name: 'pocket-vault-offline-assets',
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
          /\/(?:PdfPreview-|pdf\.worker\.|ocr-|tesseract-core-|worker\.min-|readDocument-)/.test(
            file,
          ),
        )
        const manifest = {
          scanner,
          id: buildId,
          files: [
            'index.html',
            ...supportFiles,
            'manifest.webmanifest',
            'wallet.png',
            'launch-rosette.svg',
            'apple-touch-icon.png',
            'pocket-vault-192.png',
            'pocket-vault-512.png',
            'pocket-vault-maskable.png',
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
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          'card-order': ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities'],
        },
        // Tesseract resolves language files by name within the supplied directory.
        assetFileNames: (asset) =>
          asset.names.includes('eng.traineddata.gz')
            ? 'assets/ocr-[hash]/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
