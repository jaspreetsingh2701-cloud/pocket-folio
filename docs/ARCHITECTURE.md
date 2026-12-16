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
   |-----------------------------|
Local encrypted vault        Sync client
   |                             |
IndexedDB (Web)             HTTPS API
Capacitor SQLite (Android)       |
   |                        Sync service
   |                             |
Web Crypto / crypto library   Auth + ciphertext storage
   |                             |
Local key protection        Encrypted blobs only
```

UI components must not issue storage queries or implement cryptographic operations. Feature code uses repository interfaces. The sync service must never receive plaintext vault data or usable encryption keys.

## Technology direction

- React + TypeScript + Vite.
- Capacitor for Android packaging and native plugin access.
- Tailwind CSS, React Router, Zustand, React Hook Form, and Zod where useful.
- IndexedDB (via Dexie) for Web persistence.
- Android app-private SQLite, encrypted with SQLCipher through a reviewed Capacitor-compatible integration.
- Web Crypto API for browser cryptographic primitives, with a reviewed Argon2id implementation/library where needed.
- Supabase is the preferred initial backend candidate for account authentication, Postgres metadata, and ciphertext storage; it is not trusted with plaintext or encryption keys.

Keep the dependency set small. Confirm package maintenance, platform support, and exact versions before implementation.

## Application boundaries

### Presentation
Responsive React pages, components, navigation, and interaction state. Keep the Web and Android experience visually consistent.

### Domain
Platform-independent entities, validation rules, use cases, and repository contracts. No React, Capacitor, database, or network dependencies.

### Data
Repository implementations, local database adapters, encrypted record serialization, sync API client, and migrations.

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
    sync/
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
  sync/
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

The recovery key is generated client-side once and shown for the user to save offline. Confirm that the user has saved it before completing vault setup. The server stores only the recovery-wrapped DEK, never the recovery secret.

On recovery, the client unwraps the DEK locally, verifies it, and allows the user to set a new master password by creating a new password wrapper. Account authentication recovery is separate from vault recovery. Losing both master password and recovery key means permanent loss of access.

## Synchronization protocol

Sync is optional and additive; local use remains available offline.

1. Client encrypts changed records and attachments before upload.
2. Client uploads ciphertext, opaque IDs, key/format versions, and revision metadata over HTTPS.
3. Service authenticates the account and authorizes access to that account's vault; it stores and returns ciphertext only.
4. Other clients download changes and decrypt locally after vault unlock.
5. Clients track per-record revisions and deletion tombstones.
6. Concurrent edits to the same record are surfaced for resolution or preserved as recoverable versions. Never silently overwrite personal data.

Use optimistic concurrency (expected revision / ETag or equivalent). Make upload/download operations idempotent. Minimize server-visible metadata. A server-side account reset must not reset or replace vault encryption keys.

## Storage and sync boundaries

Web local persistence uses IndexedDB through a small adapter. Android uses app-private SQLite with SQLCipher. Keep repositories independent of the concrete storage engine.

Cloud persistence contains account identifiers, opaque vault/record identifiers, ciphertext envelopes, wrapped DEK envelopes, and minimum version/revision metadata. No plaintext labels, values, filenames, document content, master password, recovery key, KEK, or DEK may be sent.

## Lock lifecycle

Lock on explicit action, inactivity, and configured background transitions. Clear decrypted state and protect routes on lock. Do not persist plaintext in browser storage, local database, logs, or sync queues.

## Error handling and tests

Use typed errors for locked vault, invalid password, invalid recovery key, authentication failure, storage quota, migration failure, corruption, sync authorization, revision conflict, and offline state.

Test crypto round trips, wrong key, tampering, nonce strategy, password rewrap, recovery, key rotation, local persistence, offline operation, sync authorization, replay/version handling, concurrent edits, and tombstone propagation. Use synthetic fixtures only.
