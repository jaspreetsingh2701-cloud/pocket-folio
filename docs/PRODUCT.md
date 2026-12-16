# Product Definition

## Vision

Pocket Folio is a private personal information vault. Store information once, organize it into categories, and reuse it for everyday forms and personal/professional profiles.

**Product promise:** Store information once. Organize it anywhere. Reuse it whenever needed.

## Platforms and delivery

- Web application built with React and TypeScript.
- Android application packaged from the shared web application using Capacitor and distributed through Google Play.
- One repository and shared product codebase.

## Privacy and portability

Each installation has an encrypted local vault and works offline. There is no cloud account, backend, or automatic synchronization in the initial release. Users move data between installations using a portable encrypted export file and import it on the destination device.

The master password unlocks the vault. A separate, randomly generated recovery key can restore access to the DEK and allow the user to set a new master password. The recovery key is shown once and must be stored safely offline. Losing both the master password and recovery key means permanent loss of vault access.

## Core user journeys

1. Create a local vault and set a master password.
2. Save and confirm the generated recovery key.
3. Optionally enable device-local biometric unlock on supported Android devices.
4. Create, edit, search, mask, reveal, and copy fields.
5. Organize fields into categories and reusable information sets.
6. Create form templates and attach documents.
7. Export the vault to an encrypted backup file and import it on another installation.

## Product modules

### Vault and categories
Store personal and professional fields in built-in or user-created categories such as Identity, Personal, Contact, Work, Pay, PF, Education, and Family.

### Custom fields
Users define labels, types, validation, required state, sensitivity, help text, placeholders, display order, and visibility. Initial types: text, multiline, number, email, phone, date, currency, dropdown, checkbox, address, sensitive text, and document reference.

### Information sets and form builder
Sets are named collections of references to existing fields (for example KYC, Job Application, and PF Transfer). Templates combine existing vault-field references with standalone questions. Reuse field IDs; do not duplicate values.

### Documents and export
Store attachments encrypted locally and inside versioned encrypted backups. Support selected profile/PDF export and encrypted backup/restore. Backup restore must be tested before production use.

### Encrypted portability
Export creates a versioned encrypted vault file. Import validates its format and integrity before restoring. The user must authenticate the backup with the master password or recovery key. Import must never silently overwrite an existing vault.


## MVP scope

- Responsive Web + Android application from one React/TypeScript codebase.
- Local vault initialization, master-password unlock, and recovery-key generation/confirmation.
- Built-in categories, field CRUD, custom fields, masking/reveal, copy, and search.
- Encrypted local persistence on both platforms.
- Basic encrypted backup/export and restore.
- No cloud account or sync in the initial release.

## Out of scope initially

- Server-side decryption or processing of vault content.
- Automatic browser form detection/filling.
- Shared or multi-user vaults.
- Social features or third-party data sharing.
- Server-side password reset that bypasses the recovery key.

## Acceptance principles

- Create, unlock, view, and edit locally without internet.
- Sensitive values are encrypted before local persistence and inside exported backups.
- Master password, recovery key, KEK, and plaintext DEK never leave the client.
- Recovery works on a second device using the recovery key and an encrypted export.
- Import validates the backup and never silently overwrites an existing vault.
- Users understand browser storage loss, device compromise, and recovery limitations.
