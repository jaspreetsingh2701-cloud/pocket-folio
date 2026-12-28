import type { CapacitorConfig } from '@capacitor/cli'
import product from './config/product.json' with { type: 'json' }

const config: CapacitorConfig = {
  appId: 'com.pocketfolio.app',
  appName: product.appName,
  webDir: 'dist',
  // Biometric responses contain short-lived key material. Never log bridge traffic.
  android: { loggingBehavior: 'none' },
}

export default config
