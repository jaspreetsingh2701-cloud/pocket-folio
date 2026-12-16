# Security Model

## Security goals

Pocket Folio stores personal and professional information locally. The security design aims to protect data at rest, restrict access while the vault is locked, and make backup/recovery behavior understandable.

This document describes intended controls. It is not a security audit or certification.

## Threat model

Protect against:
- Someone casually opening the app on an unattended unlocked device.
- Reading copied database files without the required key.
- Accidental disclosure through logs, diagnostics, screenshots, or test fixtures.
- Unauthorized access to vault screens while locked.
- Ciphertext tampering or substitution.
- Accidental loss during schema migration or backup restore.

Residual risks:
- A compromised/rooted/jailbroken device may expose data while the vault is unlocked.
- Malicious JavaScript or an XSS vulnerability in the web origin may access data while unlocked.
- Browser storage can be cleared or evicted.
- Malware, OS-level compromise, keylogging, screen capture, or physical coercion are outside what app-level encryption can fully prevent.
- Biometrics are a convenience unlock mechanism, not a substitute for the master password and recovery planning.

## Key hierarchy

Use a random Data Encryption Key (DEK) for vault data. Derive a Key Encryption Key (KEK) from the master password using a reviewed password KDF such as Argon2id, with a unique random salt and stored KDF parameters. Use the KEK to wrap the DEK.

Use authenticated encryption (AES-256-GCM or another reviewed AEAD construction) with a unique nonce per encryption under each key. Bind record identity, purpose, and format version as associated authenticated data where appropriate.

For native biometric unlock, use platform-protected key material (Android Keystore / Apple Keychain with appropriate access controls) to protect a separate DEK-wrapping path. Never make biometric data accessible to the app.

For Web, use Web Crypto and a carefully designed key lifecycle. Browser key storage has different guarantees from native hardware-backed key stores. Do not claim equivalent security across platforms.

## Password and recovery

- Never store the master password.
- Never log the password, derived keys, DEK, plaintext vault values, or document contents.
- Explain that losing the master password without a valid recovery mechanism can make data permanently inaccessible.
- Design password change as re-wrapping the DEK, not re-encrypting every record, where the key hierarchy permits.
- Define recovery/export flow before production use.

## Encryption format

Define a versioned envelope containing algorithm/version identifiers, nonce, ciphertext, and authentication tag as required by the chosen library API. Use unique nonces. Authentication failure must fail closed; never return partially decrypted plaintext.

Use associated data to prevent copying ciphertext between record IDs or data purposes.

Key rotation must support multiple key versions during migration, followed by a verified re-encryption/cleanup process.

## Lock lifecycle

- Lock on explicit user action.
- Lock after configurable inactivity.
- Lock on app background according to the selected user preference and platform capability.
- Clear decrypted in-memory state on lock.
- Re-check locked state on every protected route and resume.
- Mask sensitive values by default.
- Require deliberate reveal and re-mask after a short interval or navigation.
- Do not put plaintext into clipboard longer than necessary; clipboard clearing is best-effort and platform-dependent.

## Web-specific requirements

- Serve only over HTTPS in production.
- Apply a strict Content Security Policy and avoid unsafe inline script execution.
- Minimize dependencies and audit supply-chain changes.
- Avoid third-party scripts, analytics, and remote fonts that could access page context.
- Warn users that clearing site data may delete the vault.
- Test storage quota, browser support, OPFS/IndexedDB fallback, export/restore, and private-browsing limitations.
- A browser-origin compromise can access data while the application is unlocked.

## Native requirements

- Use app-private storage.
- Use Android Keystore and Apple Keychain APIs through reviewed platform integrations.
- Configure biometric key access with appropriate device security requirements.
- Consider screenshot/app-switcher preview protection for sensitive screens.
- Never write plaintext attachments to shared/public directories.

## Operational controls

- Synthetic data only in tests and screenshots.
- Redact exceptions and diagnostic output.
- No telemetry containing vault content.
- Dependency and license review.
- Security tests for wrong password, tampered ciphertext, wrong associated data, lock state, and key version handling.

## Release gate

Do not call the app production-ready until:
- Encryption and key management have been independently reviewed.
- Backup/restore is implemented and recovery tested.
- Lock lifecycle is tested on each platform.
- Web XSS/CSP and dependency risks are reviewed.
- Migration and corruption behavior is tested.
- No plaintext user values appear in database files, logs, or crash output.
