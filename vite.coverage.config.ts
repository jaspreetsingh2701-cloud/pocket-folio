import { relative } from 'node:path'
import { createInstrumenter } from 'istanbul-lib-instrument'
import { mergeConfig, normalizePath, type UserConfig } from 'vite'
import app from './vite.config'

// Count original TS/JSX statements before Vite transforms or minifies them.
// This config writes a separate build and is never loaded by APK or release builds.
export default mergeConfig(app, {
  build: { outDir: 'coverage/www' },
  plugins: [
    {
      name: 'vault-browser-counters',
      enforce: 'pre',
      transform(source, id) {
        const file = normalizePath(relative(process.cwd(), id))
        if (!/^src\/.*\.[jt]sx?$/.test(file)) return
        const counters = createInstrumenter({
          // Avoid dynamic code generation under the production script policy.
          coverageGlobalScope: 'globalThis',
          coverageGlobalScopeFunc: false,
          esModules: true,
          compact: false,
          produceSourceMap: true,
          parserPlugins: ['typescript', ...(file.endsWith('x') ? ['jsx'] : [])],
        })
        return {
          code: counters.instrumentSync(source, file),
          map: JSON.stringify(counters.lastSourceMap()),
        }
      },
    },
  ],
} satisfies UserConfig)
