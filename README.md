# Pocket Folio

**Your information. Your device. Your control.**

Pocket Folio is a privacy-first personal information vault for organizing and reusing personal and professional information.

## Product principles

- **One codebase:** React + TypeScript for Web and Android.
- **Local-first:** create, unlock, view, and edit the vault offline.
- **Private by design:** encrypt vault data on the client before local storage or cloud sync.
- **Recoverable:** a user-held recovery key can restore access if the master password is forgotten.
- **Optional E2EE sync:** Web and Android can share encrypted vault data; the service never receives plaintext or usable vault keys.

## Current status

The repository currently contains product and engineering documentation. The application scaffold has not yet been created.

## Planned technology

| Area | Choice |
|---|---|
| UI | React + TypeScript + Vite |
| Android | Capacitor |
| Web storage | IndexedDB + Dexie |
| Android storage | SQLite + SQLCipher |
| State / forms | Zustand, React Hook Form, Zod |
| Cryptography | AEAD, Argon2id, HKDF-SHA-256 |
| Recovery | Random high-entropy recovery key |
| Sync backend candidate | Supabase, ciphertext only |
| Tests | Vitest, React Testing Library, Playwright |

## Documentation

- [Product scope](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [Security model](docs/SECURITY.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Roadmap](docs/ROADMAP.md)
- [Technology stack](docs/TECH_STACK.md)
- [Contributing](CONTRIBUTING.md)

## Privacy notice

Never add real identity, financial, employment, family, or other personal information to source control, test fixtures, screenshots, issue descriptions, or logs. Use synthetic data only.
