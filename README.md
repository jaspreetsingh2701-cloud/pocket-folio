# Pocket Vault

**Your information. Your device. Your control.**

A privacy-first vault for storing and reusing personal and professional information.

## Decisions
- One React + TypeScript codebase for Web and Android (Capacitor).
- Local-first and usable offline; encrypt data before local persistence.
- A master password unlocks the vault; a separate recovery key restores it.
- No cloud, accounts, backend, or automatic sync in the initial release.
- Transfer data between devices with encrypted export/import.

## Technology
React, TypeScript, Vite, Capacitor, IndexedDB/Dexie (Web), SQLite/SQLCipher (Android), and reviewed cryptographic libraries.

## Documentation
- [Product](docs/PRODUCT.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md)
- [Security](docs/SECURITY.md) · [Design system](docs/DESIGN_SYSTEM.md)
- [Technology](docs/TECH_STACK.md) · [Roadmap](docs/ROADMAP.md) · [Local PWA over USB](docs/LOCAL_PWA_USB_DEVELOPMENT.md) · [Contributing](CONTRIBUTING.md)

## Status
The mobile web experience now has encrypted local vault setup/unlock and IndexedDB storage. Encrypted backup download and file-based restore are available in the mobile profile. Native Android storage and attachment backup are still pending.

## Branding and upgrades

Run `pnpm run assets` after editing the plain wallet artwork in `scripts/wallet.png` or the card pattern in `src/components/mobile/rosette.svg`. The generator exports the launcher icons, splash artwork and separate background pattern. The leather stays plain in every theme.

Pocket Vault keeps the original Android application ID, PWA ID, storage keys and encrypted backup format so existing installations can upgrade in place. Keep using the same origin and import existing `.pfolio` files as usual.

## Android development

### Prerequisites
- Node.js supported by the project
- pnpm
- Android Studio with an Android SDK
- A configured Android emulator or USB-debugging-enabled device

### First-time setup
```bash
pnpm install
pnpm build
pnpm exec cap add android
pnpm exec cap sync android
```

### Everyday development
After changing the React app:

```bash
pnpm android:sync
pnpm android:open
```

Use Android Studio to run the app on an emulator or connected device.

### Current platform limitations
The Android shell currently uses the shared React experience. Native Android encrypted storage, SQLCipher, Android Keystore integration, and biometric unlock are separate upcoming milestones. Do not treat IndexedDB as the native Android secure-storage implementation.

**Privacy:** Use synthetic data only. Never commit personal information, vault files, passwords, or keys.
