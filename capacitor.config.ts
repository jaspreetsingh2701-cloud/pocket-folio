import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.pocketfolio.app',
  appName: 'Pocket Vault',
  webDir: 'dist',
  // Biometric responses contain short-lived key material. Never log bridge traffic.
  android: { loggingBehavior: 'none' },
}

export default config
