/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_RELEASE: {
    version: string
    build: number
    builtAt: string
    id: string
  }
}
