import { defineConfig } from 'vite'
import { browserHeaders, deploymentHeaders, policyMeta } from './scripts/browserPolicy'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { publicSupport, supportFiles } from './scripts/publicSupport'
import { releaseInfo } from './scripts/release'
import { checkRelease, releaseChannel } from './scripts/readiness'

let release: ReturnType<typeof releaseInfo> & { channel: 'development' | 'internal' | 'production' }

export default defineConfig({
  preview: { headers: browserHeaders },
  plugins: [
    react(),
    tailwindcss(),
    publicSupport(),
    {
      name: 'pocket-vault-browser-policy',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace('<head>', '<head>\n    ' + policyMeta)
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: '_headers', source: deploymentHeaders })
      },
    },
    {
      name: 'pocket-vault-offline-assets',
      enforce: 'post',
      config(_, { command, isPreview }) {
        // Preview serves the finished bundle and must work without a Git checkout.
        if (isPreview) return
        const channel =
          command === 'serve'
            ? 'development'
            : releaseChannel(process.env.POCKET_VAULT_CHANNEL ?? 'internal')
        if (channel !== 'development') {
          const { allowed, ready, report } = checkRelease(channel)
          if (!allowed) throw new Error(report)
          if (!ready) console.warn(report)
        }
        release = { ...releaseInfo(), channel }
        return {
          define: { 'import.meta.env.VITE_APP_RELEASE': JSON.stringify(release) },
          esbuild:
            channel === 'production'
              ? { drop: ['console', 'debugger'] }
              : channel === 'internal'
                ? { drop: ['debugger'], pure: ['console.log', 'console.debug'] }
                : undefined,
        }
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
            'launch.js',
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
