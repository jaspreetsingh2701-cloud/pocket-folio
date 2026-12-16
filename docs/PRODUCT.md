# Product Definition

## Vision

Pocket Folio is a private pocket-sized information vault. A person stores information once, organizes it into categories, and reuses it when completing everyday forms or preparing personal and professional profiles.

**Product promise:** Store information once. Organize it anywhere. Reuse it whenever needed.

## Target platforms

- Android
- iOS
- Web

The first release is local-only. Each installation owns its own vault. There is no automatic synchronization between devices.

## Core user journeys

1. Create a local vault and establish a master password.
2. Optionally enable biometric unlock on a supported native device.
3. Create or edit categories and fields.
4. View, reveal, mask, search, and copy saved values.
5. Create information sets that reference existing fields.
6. Create form templates using existing vault fields and standalone questions.
7. Attach documents and export selected information.
8. Create and restore an encrypted backup.

## Product modules

### Vault
The primary store for personal and professional information. Users can create, edit, search, reveal, mask, and copy field values.

### Categories
Organize fields into built-in or user-created categories. Suggested defaults: Identity, Personal, Contact, Work, Pay, PF, Education, Family.

### Custom fields
Users define fields with a label, type, validation, required state, sensitivity, help text, placeholder, display order, and visibility settings.

Initial field types:
- Text
- Multiline text
- Number
- Email
- Phone
- Date
- Currency
- Dropdown
- Checkbox
- Address
- Sensitive text
- File/document reference

### Information sets
Named collections of references to existing fields (for example KYC, Job Application, and PF Transfer). A field can appear in multiple sets without duplicating its value.

### Form builder
Reusable templates containing existing vault-field references and independent questions. Templates define presentation order, custom labels, required state, and validation.

### Documents
Locally stored encrypted attachments. The UI may associate documents with fields or records.

### Export and backup
Generate a selected one-page profile/PDF and encrypted backup. Backup restore must be tested before the app is considered suitable for storing important data.

### Security
Master password, optional native biometric unlock, lock lifecycle, inactivity timeout, key management, and safe recovery guidance.

## MVP scope

The first usable MVP includes:
- Local vault initialization.
- Master password unlock.
- Optional biometric unlock on supported native platforms.
- Built-in categories.
- Field CRUD and custom fields.
- Sensitive value masking/reveal.
- Copy and search.
- Reusable information sets.
- Local persistence on mobile and web.
- Security and database tests.

Form builder, document management, PDF export, and encrypted backup follow after the core vault is reliable.

## Out of scope for initial release

- Backend, account registration, and cloud storage.
- Cross-device sync.
- Automatic browser form detection/filling.
- Third-party data sharing or analytics containing user information.
- Multi-user/shared vaults.

## Product acceptance principles

- No network connection is required to create, unlock, view, or edit the local vault.
- Data survives application restarts and normal device/browser restarts.
- Sensitive values are encrypted at rest.
- The master password is never stored.
- The same field can be reused in several sets/templates.
- Users receive clear warnings about browser storage deletion and password recovery limits.
