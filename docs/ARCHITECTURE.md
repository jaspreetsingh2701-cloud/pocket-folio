# Architecture

## Architectural style

Pocket Folio uses a feature-first Flutter structure with clear presentation, domain, and data boundaries. The app is local-first and has no backend dependency in the initial release.

## High-level flow

```text
Flutter UI
   |
Riverpod state / feature controllers
   |
Domain entities and use cases
   |
Feature repositories (interfaces)
   |
Repository implementations
   |----------------------------|
Drift DAOs                 Security services
   |                       |
SQLite / Web storage       Key management + AEAD
   |
Local device/browser storage
```

UI code must not issue SQL directly or implement cryptographic operations. Domain code must not depend on Flutter widgets or platform plugins.

## Layers

### Presentation
Flutter pages, widgets, routes, and Riverpod providers/notifiers. Responsible for rendering state and forwarding user actions.

### Domain
Entities, repository contracts, validation rules, and use cases. Keep domain logic platform-independent.

### Data
Repository implementations, Drift DAOs, database mappings, and local file adapters.

### Core platform services
Database initialization, cryptography, key management, authentication/biometrics, secure storage adapters, file storage, and lifecycle/lock coordination.

## Proposed feature-first source layout

```text
lib/
  main.dart
  app/
    app.dart
    bootstrap.dart
    router.dart
    app_providers.dart
  core/
    database/
      app_database.dart
      tables/
      daos/
      migrations/
    security/
      encryption_service.dart
      key_management_service.dart
      authentication_service.dart
      secure_storage_service.dart
    files/
    theme/
    widgets/
    errors/
    utils/
  features/
    onboarding/
    authentication/
    dashboard/
    vault/
    categories/
    custom_fields/
    information_sets/
    form_builder/
    documents/
    profile_export/
    settings/
  shared/
    validators/
    extensions/
    models/
```

Feature internals should follow a consistent pattern where useful:

```text
feature/
  data/
  domain/
    entities/
    repositories/
    usecases/
  presentation/
    pages/
    widgets/
    providers/
```

Avoid creating empty layers or one-class abstractions without a clear reason. Keep simple features simple.

## State management

Riverpod is the dependency-injection and state-management layer. Providers expose repository-backed state. Use explicit command/use-case methods for writes. Do not keep decrypted sensitive values in long-lived global providers; keep reveal state short-lived and clear it on lock/background transitions.

## Routing

GoRouter owns navigation. Authentication/vault state gates protected routes. A locked vault must not leave sensitive screens accessible through browser history or native navigation.

## Persistence

Use Drift as the database access layer:
- Native platforms: SQLite database in the app-private support directory.
- Web: Drift's supported web storage backend; evaluate OPFS availability and IndexedDB fallback using the selected Drift version and browser matrix.
- Use schema migrations and transactions.
- Enable and verify foreign-key constraints.
- Keep database initialization behind a single application bootstrap path.

The repository abstraction isolates features from the persistence implementation.

## Encryption boundary

Repositories pass plaintext only to a narrow encryption/decryption service at the point required. Persist ciphertext, nonce, authentication tag (if represented separately by the selected library), and version metadata. Prefer an AEAD API that returns a combined authenticated ciphertext representation where appropriate.

Use associated data to bind ciphertext to record identity and purpose, preventing ciphertext substitution across records. Define a format/version envelope to support future key rotation and algorithm migration.

## Platform-specific adapters

Use interfaces for:
- Key management.
- Biometric authentication.
- Secure key wrapping.
- Local file storage.
- Web persistence capability detection.

Native and web implementations may differ. Do not pretend browser storage has the same security guarantees as Android Keystore or Apple Keychain.

## No backend

No API client, server authentication, remote database, analytics pipeline, crash payload containing user data, or cloud sync is required for the initial architecture.

## Error handling

Use typed application errors for locked vault, invalid password, storage unavailable/quota exceeded, migration failure, corruption/authentication failure, unsupported biometric capability, and backup incompatibility. Avoid exposing secrets or ciphertext in error logs.

## Testing boundaries

- Unit-test domain rules and validators.
- Test repositories against a temporary database.
- Test migrations from previous schema versions.
- Test cryptographic round trips, tampering, wrong-key failure, nonce uniqueness strategy, and key wrapping/unwrapping.
- Widget-test locked/unlocked navigation and reveal/mask behavior.
- Integration-test persistence on each target platform.
