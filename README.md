# Pocket Folio

**Your information. Your device. Your control.**

Pocket Folio is a local-first personal information vault for storing, organizing, and reusing personal and professional information across mobile and web.

## Product principles

- **Local-first:** the vault works without an account, server, or internet connection.
- **Private by design:** vault content is encrypted at rest; secrets are never logged.
- **Reusable data:** create a field once and reuse it in information sets and form templates.
- **Portable:** users can export and restore encrypted backups.
- **Cross-platform:** Flutter application targeting Android, iOS, and Web.

## Current status

The repository is in the **M0 — Foundation and architecture** stage. This initial commit establishes product and engineering documentation. It does not yet contain a Flutter application.

## Planned technology

| Area | Choice |
|---|---|
| Framework | Flutter / Dart |
| State management | Riverpod |
| Navigation | GoRouter |
| Local database | Drift |
| Native persistence | SQLite |
| Web persistence | Drift Web storage backend (OPFS where supported, IndexedDB fallback as supported by the selected Drift/web stack) |
| Authentication | Master password plus optional native biometrics |
| Cryptography | Authenticated encryption; password-based key derivation |
| Testing | flutter_test, integration_test |

Exact package versions and platform compatibility will be verified during M0 before implementation.

## Documentation

- [Product scope](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [Security model](docs/SECURITY.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Roadmap](docs/ROADMAP.md)
- [Technology stack](docs/TECH_STACK.md)
- [Contributing](CONTRIBUTING.md)

## Non-goals for the first release

- Cloud accounts or server-side storage.
- Automatic synchronization between devices.
- Server-side processing of personal information.
- Browser form auto-fill.
- Sharing data with third-party services.

## Development

The Flutter project scaffold will be added in M0. Until then, this repository contains the product and technical baseline only.

## Privacy notice

Do not add real PAN, Aadhaar, bank, salary, identity-document, or other personal data to source control, test fixtures, screenshots, issue descriptions, or logs. Use synthetic test data only.
