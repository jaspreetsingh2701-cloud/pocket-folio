/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_RELEASE: {
    version: string
    channel: 'development' | 'internal' | 'production'
    build: number
    builtAt: string
    id: string
  }
}
