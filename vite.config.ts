import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { publicSupport, supportFiles } from './scripts/publicSupport'
import { releaseInfo } from './scripts/release'

let release: ReturnType<typeof releaseInfo>

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    publicSupport(),
    {
      name: 'pocket-vault-offline-assets',
      enforce: 'post',
      config(_, { isPreview }) {
        // Preview serves the finished bundle and must work without a Git checkout.
        if (isPreview) return
        release = releaseInfo()
        return { define: { 'import.meta.env.VITE_APP_RELEASE': JSON.stringify(release) } }
      },
      generateBundle(_, bundle) {
        // Only the network should answer update checks, even when the app shell is cached.
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(release) })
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
          id: release.id,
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
