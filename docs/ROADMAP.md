# Implementation Roadmap

## M0 — Web and Android foundation
- [ ] Initialize React + TypeScript + Vite application.
- [ ] Add Capacitor Android platform in the same repository.
- [ ] Configure linting, formatting, typecheck, and CI.
- [ ] Establish responsive design tokens and app navigation.
- [ ] Verify Web and Android builds.

**Exit criteria:** same application runs in browser and Android emulator/device.

## M1 — Local vault and cryptographic foundation
- [ ] Implement Web IndexedDB and Android SQLCipher adapters.
- [ ] Generate a random 256-bit DEK.
- [ ] Implement versioned AEAD envelopes and unique nonce handling.
- [ ] Implement master-password KDF and DEK wrapper.
- [ ] Generate recovery key, recovery wrapper, save confirmation, and recovery flow.
- [ ] Implement lock/unlock lifecycle and sensitive-state clearing.

**Exit criteria:** offline vault works on both platforms; wrong password/recovery key and ciphertext tampering fail closed; recovery key can restore the DEK and re-wrap it under a new password.

## M2 — Vault features
- [ ] Dashboard and default categories.
- [ ] Field create/edit/delete, custom fields, masking/reveal, copy.
- [ ] Search and filtering.
- [ ] Information sets and reusable field references.

**Exit criteria:** users can securely manage and reuse personal/professional information offline.

## M3 — Encrypted backup and restore
- [ ] Versioned encrypted export format.
- [ ] Include required encrypted data and wrapped-key metadata, never plaintext keys.
- [ ] Restore validation, integrity checks, and compatibility handling.

**Exit criteria:** verified backup can be restored with the master password or recovery key.

## M4 — Account and E2EE sync
- [ ] Account authentication separate from vault unlock.
- [ ] Minimal sync schema and strict per-account authorization.
- [ ] Upload/download encrypted envelopes only.
- [ ] Offline queue, idempotency, revision checks, and tombstones.
- [ ] Same-record conflict detection and resolution UI.
- [ ] Multi-device recovery and sync tests.

**Exit criteria:** Web and Android synchronize the same vault without the service receiving plaintext or usable vault keys.

## M5 — Documents and profile export
- [ ] Encrypted attachment storage and associations.
- [ ] Selected one-page profile preview and PDF export.
- [ ] Large-file handling and storage quota errors.

**Exit criteria:** documents remain encrypted at rest and in sync payloads; selected profile export works.

## M6 — Quality and release
- [ ] Unit, component, integration, security, and end-to-end suites.
- [ ] Browser storage and Android device matrix.
- [ ] Recovery, migration, corruption, offline, sync conflict, and authorization tests.
- [ ] Accessibility, performance, and dependency review.
- [ ] CSP/XSS and threat-model review.
- [ ] Google Play signing, store listing, privacy disclosures, and release checks.

**Exit criteria:** security release gate in SECURITY.md is met; Web and Android builds are tested.

## Working rules

- Deliver small, reviewable pull requests.
- Keep the first usable release focused; sync follows the secure local vault foundation.
- Local create/unlock/read/edit must work offline.
- Update docs with implementation changes.
- Use synthetic data only.
- Never log or commit real personal information or secrets.
