# Product

## Purpose
Pocket Folio is a private vault for storing, organizing, and reusing personal and professional information.

## Platforms
- Web: React + TypeScript.
- Android: the same app packaged with Capacitor.
- One repository and shared product code.

## Privacy and portability
The vault is stored locally and works offline. There is no cloud account, backend, or automatic sync in the initial release.

Move data between devices with a versioned encrypted backup file. Import requires the master password or recovery key and must not silently replace an existing vault.

The master password unlocks the vault. A separately generated recovery key restores access and allows a new password to be set. Losing both means the vault cannot be recovered.

## Core features
- Built-in and custom categories and fields.
- Mask, reveal, copy, search, and filter values.
- Reusable information sets and form templates.
- Encrypted document attachments.
- Encrypted full-vault export/import.
- Optional device-local biometric unlock on supported Android devices.

## MVP boundaries
Build the local vault, recovery, field management, and encrypted backup/restore first. Profile/PDF export and document workflows follow.

Out of scope: cloud sync, accounts, shared vaults, server-side processing, and automatic browser form filling.

## Acceptance criteria
- Create, unlock, view, and edit without internet.
- Encrypt user data before local persistence and backup export.
- Keep passwords, recovery secrets, KEKs, and plaintext DEKs on the client only.
- Restore backups across Web and Android.
- Validate imports before changing local data; never overwrite silently.
- Explain local-storage loss and recovery limitations.
