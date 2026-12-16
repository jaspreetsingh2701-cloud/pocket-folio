# Architecture

## Product shape

Pocket Folio is one TypeScript application delivered as:
- Web app: React + Vite.
- Android app: the same web application packaged with Capacitor.

Use one repository and one shared UI/business-logic codebase. Add platform-specific adapters only where browser and Android capabilities differ. No separate React Native or Flutter application.

## High-level flow

```text
React UI (Web / Capacitor Android)
   |
Feature state and use cases
   |
Repositories and platform adapters
   |
Local encrypted vault
   |-----------------------------|
IndexedDB (Web)       Capacitor SQLite (Android)
   |
Web Crypto / reviewed crypto library
   |
Encrypted export / import file
```

UI components must not issue storage queries or implement cryptographic operations. Feature code uses repository interfaces. Cryptographic and storage boundaries must prevent plaintext from entering persistent storage or exported files.

## Technology direction

- React + TypeScript + Vite.
- Capacitor for Android packaging and native plugin access.
- Tailwind CSS, React Router, Zustand, React Hook Form, and Zod where useful.
- IndexedDB (via Dexie) for Web persistence.
- Android app-private SQLite, encrypted with SQLCipher through a reviewed Capacitor-compatible integration.
- Web Crypto API for browser cryptographic primitives, with a reviewed Argon2id implementation/library where needed.
- No backend or cloud dependency in the initial release. Cross-device transfer uses encrypted export/import.

Keep the dependency set small. Confirm package maintenance, platform support, and exact versions before implementation.

## Application boundaries

### Presentation
Responsive React pages, components, navigation, and interaction state. Keep the Web and Android experience visually consistent.

### Domain
Platform-independent entities, validation rules, use cases, and repository contracts. No React, Capacitor, database, or network dependencies.

### Data
Repository implementations, local database adapters, encrypted record serialization, encrypted backup import/export services, and migrations.

### Security
Narrow services for password KDF, AEAD, key wrapping, recovery, lock lifecycle, and platform key protection. Plaintext should exist only in memory for the shortest practical period.

## Suggested source layout

```text
src/
  app/
  components/
  features/
    onboarding/
    authentication/
    dashboard/
    vault/
    categories/
    custom-fields/
    information-sets/
    form-builder/
    documents/
    settings/
    backup/
  lib/
    crypto/
    recovery/
    validation/
    errors/
  storage/
    repositories/
    web/
    android/
    migrations/
  backup/
    client/
    protocol/
  styles/
  types/
android/                 # Capacitor-generated native project
docs/
capacitor.config.ts
vite.config.ts
```

Avoid unnecessary layers and abstractions for a small application.

## Local vault and key lifecycle

Generate one random 256-bit DEK per vault. Encrypt all user-controlled values and document contents with an established AEAD construction and unique nonces. Derive a password KEK with Argon2id to wrap the DEK. Generate a separate high-entropy recovery key and use a domain-separated HKDF-derived KEK to create an independent recovery wrapper for the same DEK.

The master password and recovery key never leave the client. Store only salts, KDF parameters, encrypted wrappers, and version metadata. Android may additionally keep a device-specific DEK wrapper protected by Android Keystore for optional biometric unlock. Web key handling has weaker platform guarantees and must be documented separately.

## Recovery

The recovery key is generated client-side once and shown for the user to save offline. Confirm that the user has saved it before completing vault setup. The local vault and encrypted export contain only the recovery-wrapped DEK, never the recovery secret.

On recovery, the client unwraps the DEK locally, verifies it, and allows the user to set a new master password by creating a new password wrapper. Account authentication recovery is separate from vault recovery. Losing both master password and recovery key means permanent loss of access.

## Encrypted export and import

Export serializes the vault into a versioned portable format and encrypts the complete payload before writing the file. Include encrypted records, attachments, required wrapped-key envelopes, schema/format versions, and integrity metadata. Never include plaintext passwords, recovery secrets, KEKs, or DEKs.

Import validates the file format, authenticates/decrypts locally using the master password or recovery key, and validates the complete payload before changing local storage. Restore transactionally; require explicit user choice before replacing an existing vault. Preserve stable IDs and relationships. Keep format migrations versioned and tested.

## Storage boundaries

Web local persistence uses IndexedDB through a small adapter. Android uses app-private SQLite with SQLCipher. Keep repositories independent of the concrete storage engine.

The encrypted export file is the only supported cross-device transfer mechanism in the initial release. The user chooses how to transfer it; Pocket Folio does not upload it.

## Lock lifecycle

Lock on explicit action, inactivity, and configured background transitions. Clear decrypted state and protect routes on lock. Do not persist plaintext in browser storage, local database, logs, or backup staging.

## Error handling and tests

Use typed errors for locked vault, invalid password, invalid recovery key, authentication failure, storage quota, migration failure, corruption, backup validation and import conflict.

Test crypto round trips, wrong key, tampering, nonce strategy, password rewrap, recovery, key rotation, local persistence, offline operation, backup validation, cross-platform restore, interrupted imports, and migration compatibility. Use synthetic fixtures only.
