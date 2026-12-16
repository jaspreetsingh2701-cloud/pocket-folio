# Product Definition

## Vision

Pocket Folio is a private personal information vault. Store information once, organize it into categories, and reuse it for everyday forms and personal/professional profiles.

**Product promise:** Store information once. Organize it anywhere. Reuse it whenever needed.

## Platforms and delivery

- Web application built with React and TypeScript.
- Android application packaged from the shared web application using Capacitor and distributed through Google Play.
- One repository and shared product codebase.

## Privacy and sync model

Each installation has an encrypted local vault and works offline. Optional account-based synchronization lets the user's Web and Android installations share the same vault.

Synchronization is end-to-end encrypted: clients encrypt before upload and decrypt after download. The service stores ciphertext and minimum metadata only; it must never receive plaintext vault content, master password, recovery key, KEK, or DEK.

The master password unlocks the vault. A separate, randomly generated recovery key can restore access to the DEK and allow the user to set a new master password. The recovery key is shown once and must be stored safely offline. Losing both the master password and recovery key means permanent loss of vault access.

## Core user journeys

1. Create a local vault and set a master password.
2. Save and confirm the generated recovery key.
3. Optionally create an account and enable encrypted sync.
4. Optionally enable device-local biometric unlock on supported Android devices.
5. Create, edit, search, mask, reveal, and copy fields.
6. Organize fields into categories and reusable information sets.
7. Create form templates and attach documents.
8. Export selected information and create/restore encrypted backups.
9. Access the same vault on Web and Android after unlocking and synchronizing.

## Product modules

### Vault and categories
Store personal and professional fields in built-in or user-created categories such as Identity, Personal, Contact, Work, Pay, PF, Education, and Family.

### Custom fields
Users define labels, types, validation, required state, sensitivity, help text, placeholders, display order, and visibility. Initial types: text, multiline, number, email, phone, date, currency, dropdown, checkbox, address, sensitive text, and document reference.

### Information sets and form builder
Sets are named collections of references to existing fields (for example KYC, Job Application, and PF Transfer). Templates combine existing vault-field references with standalone questions. Reuse field IDs; do not duplicate values.

### Documents and export
Store attachments encrypted locally and in sync payloads. Support selected profile/PDF export and versioned encrypted backup. Backup restore must be tested before production use.

### Account and encrypted sync
Account authentication authorizes access to ciphertext. It does not unlock the vault. Sync is optional, works across the user's devices, and must support offline edits, revision checks, deletion tombstones, and visible conflict resolution.

## MVP scope

- Responsive Web + Android application from one React/TypeScript codebase.
- Local vault initialization, master-password unlock, and recovery-key generation/confirmation.
- Built-in categories, field CRUD, custom fields, masking/reveal, copy, and search.
- Encrypted local persistence on both platforms.
- Basic encrypted backup/export and restore.
- Account authentication and E2EE sync may follow the reliable local vault foundation; do not delay the core offline experience for sync.

## Out of scope initially

- Server-side decryption or processing of vault content.
- Automatic browser form detection/filling.
- Shared or multi-user vaults.
- Social features or third-party data sharing.
- Server-side password reset that bypasses the recovery key.

## Acceptance principles

- Create, unlock, view, and edit locally without internet.
- Sensitive values are encrypted at rest and before upload.
- Master password, recovery key, KEK, and DEK are never sent to the service.
- Recovery works on a second device using the recovery key and authenticated encrypted vault data.
- Concurrent edits are not silently lost.
- Users understand browser storage loss, device compromise, and recovery limitations.
