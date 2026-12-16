# Architecture

## Application
One React + TypeScript + Vite app serves Web and Android through Capacitor. Keep domain logic shared; isolate platform-specific storage and native features behind adapters.

```text
React UI → Features / domain → Repository interfaces
                              ├─ Web: IndexedDB
                              └─ Android: SQLCipher
Local crypto → Encrypted export / import
```

No backend, cloud storage, account system, or automatic sync in the initial release.

## Boundaries
- **UI:** presentation and interaction only.
- **Domain:** entities, validation, and use cases; platform-independent.
- **Data:** repositories, local database adapters, migrations, backup serialization.
- **Security:** encryption, key derivation/wrapping, recovery, and lock lifecycle.

Keep dependencies and abstractions small. UI components must not query databases or implement cryptography.

## Local storage
- Web: IndexedDB through Dexie.
- Android: app-private SQLite with SQLCipher through a reviewed Capacitor integration.
- Encrypt user-controlled content before persistence.
- Keep plaintext in memory only while unlocked; clear it on lock.

## Key lifecycle
Generate a random 256-bit DEK per vault. Encrypt records and attachments with reviewed authenticated encryption and unique nonces. Derive a password KEK with Argon2id to wrap the DEK.

Generate a separate high-entropy recovery key. Derive a recovery KEK with HKDF-SHA-256 and vault-specific context to wrap the same DEK independently. Store wrappers and KDF metadata, never the password or recovery secret.

Android may offer optional device-local biometric unlock using Android Keystore. It is not a recovery mechanism.

## Encrypted export/import
Use one versioned file format on Web and Android. Export encrypted records, attachments, wrapped-key envelopes, and required format/KDF metadata. Never include plaintext secrets or keys.

Import must authenticate and validate the entire file before changing storage. Restore transactionally and require explicit confirmation before replacing an existing vault. Preserve IDs and relationships.

## Testing
Test crypto round trips, wrong keys, tampering, recovery, password changes, local persistence, offline use, cross-platform restore, interrupted imports, and migrations. Use synthetic data only.
