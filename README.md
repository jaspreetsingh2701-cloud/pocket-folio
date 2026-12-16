# Pocket Folio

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
- [Technology](docs/TECH_STACK.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md)

## Status
The mobile web experience now has encrypted local vault setup/unlock and IndexedDB storage. Encrypted backup serialization, validation, and transactional restore APIs are implemented; user-facing backup controls and native Android storage are still pending.

**Privacy:** Use synthetic data only. Never commit personal information, vault files, passwords, or keys.
