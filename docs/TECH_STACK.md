# Technology Stack

## Selected direction

| Layer | Technology | Notes |
|---|---|---|
| Cross-platform UI | Flutter | Android, iOS, Web |
| Language | Dart | Null safety |
| UI system | Material 3 + Pocket Folio tokens | Custom component system |
| State and DI | Riverpod | Reactive feature state |
| Navigation | GoRouter | Route guards |
| Local database | Drift | Typed SQL and migrations |
| Native persistence | SQLite | App-private local database |
| Web persistence | Drift Web backend | Validate OPFS/IndexedDB backend support |
| Authentication | Master password | Local unlock; no server account |
| Biometrics | local_auth + platform key adapter | Native only where supported |
| Cryptography | Reviewed AEAD and KDF libraries | Verify platform availability and maintenance |
| PDF | pdf / printing | Later milestone |
| Tests | flutter_test / integration_test | Unit, widget, integration |
| CI | GitHub Actions | Analyze, test, build |

## Package selection policy

Pin compatible package versions after checking:
- Current stable release.
- Flutter and Dart SDK constraints.
- Android, iOS, and Web support.
- Maintenance and security history.
- Transitive dependencies and license.
- Web persistence behavior and browser compatibility.
- Cryptographic algorithm/API support.

Do not assume one plugin has identical security semantics on native and Web.

## Expected packages to evaluate

### Runtime
- flutter_riverpod
- go_router
- drift
- drift_flutter
- sqlite3 (platform support as required by selected Drift setup)
- local_auth
- cryptography or another reviewed cryptography package
- path_provider (native file paths)
- pdf
- printing

### Development
- flutter_lints
- build_runner
- drift_dev
- riverpod_generator (if generated providers are selected)
- mocktail

Do not add all candidates blindly. M0 should verify package compatibility, use only what is needed, and record actual versions in pubspec.lock.

## Platform caveats

- Web database backend and persistence must be verified in supported browsers.
- Native secure key storage does not translate directly to Web.
- WebCrypto and origin security require a dedicated key-management implementation and strict CSP.
- Biometrics are not a general Web feature and must be treated as optional native capability.
- PDF/file APIs and paths differ across platforms.
