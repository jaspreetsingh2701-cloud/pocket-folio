# Security Model

## Security goals

Pocket Folio protects personal and professional information across Web and Android. Vault contents are encrypted on the client before persistence or synchronization. The sync service stores and transfers ciphertext; it must not receive passwords, plaintext values, or usable vault keys.

This is an intended design, not a security audit or certification.

## Threat model and limits

Protect against casual access to an unattended unlocked device, offline database/blob theft, ciphertext tampering, unauthorized vault access, and accidental disclosure through logs or diagnostics.

Residual risks include compromised devices, malware, keylogging, physical coercion, malicious JavaScript/XSS while the Web vault is unlocked, browser storage eviction, and denial of service or deletion by the sync provider. E2EE does not hide all metadata (for example account identity, approximate sizes, or access timing).

## Key hierarchy

- Generate a cryptographically random 256-bit Data Encryption Key (DEK) when creating a vault.
- Encrypt vault records and attachments with an established AEAD construction (for example AES-256-GCM), using a unique nonce per encryption under a key.
- Bind vault ID, record ID, content purpose, and format version as authenticated associated data where appropriate.
- Derive a Key Encryption Key (KEK) from the master password using Argon2id, a unique random salt, and versioned KDF parameters. The KEK wraps the DEK; it does not directly encrypt every record.
- Never upload the master password, derived KEK, plaintext DEK, or decrypted vault content.

Use a reviewed cryptographic library. Do not design custom primitives or reuse nonces. Authentication failure must fail closed.

## Recovery key (selected recovery model)

At vault creation, generate a high-entropy recovery secret using a cryptographically secure random generator (target: 256 bits). Present it once in a human-storable encoding with typo detection/checksum, require the user to confirm they saved it, and strongly recommend offline storage. Do not derive it from the master password.

Use a domain-separated KDF such as HKDF-SHA-256 with the recovery secret, vault ID, and fixed context to derive a recovery KEK. Use that KEK to wrap the same DEK with AEAD. Store only the recovery-wrapped DEK envelope and non-secret format metadata in the vault/sync service. The recovery secret itself must never be stored or transmitted.

Maintain two independent DEK wrappers:
1. Password wrapper: Argon2id-derived KEK wraps the DEK.
2. Recovery wrapper: recovery-secret-derived KEK wraps the DEK.

Recovery flow:
1. User supplies the recovery key on a new or existing installation.
2. Client derives the recovery KEK and authenticates/decrypts the recovery wrapper.
3. Client verifies the DEK by successfully authenticating vault content or a dedicated key-check envelope.
4. User sets a new master password; client derives a fresh password KEK and creates a new password wrapper for the same DEK.
5. Recovery wrapper remains valid unless the user explicitly rotates the recovery key.
6. Clear recovery secret and temporary key material from application memory as soon as practical.

A recovery key restores cryptographic access; it does not authenticate the cloud account. Account access recovery and vault decryption recovery are separate. If both the master password and recovery key are lost, the vault is unrecoverable. Do not offer a server-side password reset that implies otherwise.

Recovery-key rotation must create and verify a new wrapper before replacing the old one. Explain that anyone possessing the recovery key may be able to recover the vault.

## Password and native unlock

- Never store the master password.
- Password change re-wraps the DEK; it does not require re-encrypting every record.
- Optional Android biometric unlock may protect a device-specific local DEK wrapper using Android Keystore through a reviewed native integration. Biometrics are not sent to the app or server.
- Device biometric unlock is device-local and is not a cross-device recovery mechanism.

## Encryption envelope and key rotation

Use a versioned envelope with algorithm identifier, key version, nonce, ciphertext, authentication tag (or combined AEAD output), and required non-secret metadata. Bind ciphertext to record identity and purpose using associated data.

Support key-version migration. Rotation requires verified re-encryption and a safe cleanup process; do not discard old wrappers or ciphertext until the new version is verified.

## End-to-end encrypted synchronization

- Encrypt locally before upload; decrypt only after download on an unlocked client.
- The service stores opaque vault IDs, encrypted payloads, wrapped DEK envelopes, schema/format versions, and minimum sync metadata.
- Server authentication tokens authorize access to ciphertext only; they are not encryption keys.
- Use TLS in transit, strict authorization per vault, and optimistic concurrency/version checks.
- Use record-level revisions and tombstones for deletes. Detect concurrent edits to the same record and preserve both versions or request user resolution; do not silently use last-write-wins for personal data.
- Do not log payloads, keys, recovery secrets, or plaintext. Minimize timestamps, sizes, and other metadata where practical.
- A compromised sync account may expose, delete, replay, or withhold ciphertext. Clients must validate versioning and authenticated content; E2EE does not prevent denial of service.
- Sync must never be required to create, unlock, view, or edit the local vault.

## Lock lifecycle

- Lock explicitly, after configurable inactivity, and on background according to user preference and platform capability.
- Clear decrypted application state on lock and re-check protected routes on resume/navigation.
- Mask sensitive values by default; reveal deliberately and re-mask on timeout/navigation.
- Clipboard clearing is best-effort and platform-dependent.

## Web-specific requirements

- HTTPS only in production; strict Content Security Policy; avoid unsafe inline scripts.
- Minimize dependencies; no third-party scripts, analytics, or remote fonts with access to page context.
- Treat XSS or a compromised application update as capable of stealing plaintext/key material while unlocked.
- Warn users that browser site-data clearing can destroy the local copy. Test browser storage quotas, persistence permissions, private browsing, export/restore, and supported browser behavior.
- Browser key storage does not provide the same guarantees as Android Keystore.

## Native requirements

- Use app-private storage and Android Keystore for device-local key protection.
- Keep biometric unlock optional and device-specific.
- Never write plaintext attachments to shared/public directories.
- Consider screenshot and app-switcher preview protection for sensitive screens.

## Operational controls and release gate

Use synthetic data in tests. Redact exceptions. No telemetry containing vault content. Review dependencies, licenses, CSP, and supply-chain changes.

Do not call the product production-ready until encryption/key management and recovery have been independently reviewed; wrong-password, tampering, recovery, key rotation, lock, sync authorization, conflict, backup/restore, migration, and corruption tests pass; and no plaintext user values appear in databases, sync payloads, logs, or crash output.
