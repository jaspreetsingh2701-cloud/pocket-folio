# Implementation Roadmap

## M0 — Foundation and architecture
- [ ] Verify Flutter/Dart toolchain and supported versions.
- [ ] Initialize Flutter app for Android, iOS, and Web.
- [ ] Configure linting, formatting, and generated-code workflow.
- [ ] Add Riverpod and GoRouter.
- [ ] Add Drift and verify native/web persistence spike.
- [ ] Define platform adapters and error model.
- [ ] Prototype encryption and key wrapping on native and web.
- [ ] Add CI checks and smoke tests.
- [ ] Confirm documentation against implementation.

**Exit criteria:** app builds on Web and Android; local persistence survives restart; cryptographic proof of concept passes on each supported platform. iOS build should be verified on a macOS runner/development environment.

## M1 — Vault security foundation
- [ ] First-run vault initialization.
- [ ] Master password and password KDF.
- [ ] DEK generation and wrapping.
- [ ] Native biometric wrapping path where supported.
- [ ] Lock/unlock lifecycle and inactivity lock.
- [ ] Security failure states and tests.

**Exit criteria:** locked vault cannot expose protected screens or plaintext; wrong password and tampering fail closed.

## M2 — Dashboard and vault CRUD
- [ ] Dashboard with default categories.
- [ ] Add/edit/delete fields and values.
- [ ] Mask/reveal sensitive values.
- [ ] Copy values.
- [ ] Search and filtering.
- [ ] Empty/loading/error states.

**Exit criteria:** a user can securely manage basic personal and professional fields offline.

## M3 — Dynamic custom fields
- [ ] Field metadata model.
- [ ] Field type renderer and editor.
- [ ] Validation configuration.
- [ ] Custom categories.
- [ ] Reordering and field visibility.
- [ ] Repeatable record-group model.

**Exit criteria:** custom fields are created and rendered without database schema changes.

## M4 — Information sets
- [ ] Create/rename/delete sets.
- [ ] Select existing fields.
- [ ] Reorder set fields.
- [ ] Copy selected set values.
- [ ] Handle missing/empty values.

**Exit criteria:** same field can be reused across multiple sets without duplicated values.

## M5 — Form builder
- [ ] Create templates.
- [ ] Add vault-field references.
- [ ] Add standalone questions.
- [ ] Custom labels, ordering, required state, validation.
- [ ] Save and edit templates.

**Exit criteria:** templates can be reused without mutating the source vault field definitions.

## M6 — Documents and export
- [ ] Encrypted attachment storage.
- [ ] Attachment associations.
- [ ] One-page profile preview.
- [ ] PDF export.
- [ ] Versioned encrypted backup.
- [ ] Restore and integrity validation.

**Exit criteria:** user can export selected information and perform a verified encrypted backup/restore cycle.

## M7 — Quality and release
- [ ] Unit, widget, integration, and security suites.
- [ ] Migration and corruption tests.
- [ ] Web browser/storage matrix.
- [ ] Native device matrix.
- [ ] Accessibility review.
- [ ] Performance and memory review.
- [ ] Threat-model review and remediation.
- [ ] Release documentation.

**Exit criteria:** release criteria in SECURITY.md and PRODUCT.md are met.

## Working rules

- Deliver one milestone in small, reviewable pull requests.
- Prefer tests with each feature.
- Update docs when behavior or architecture changes.
- Never use real personal information in fixtures.
- Do not add cloud services without an explicit product decision.
