# Database Design

## Concurrent editing in IndexedDB

Database version 3 adds a local revision to the active vault row. Existing version 2 records remain in place. Close older tabs before updating. Older builds cannot reopen the upgraded database for writing.

The app reads the revision and encrypted records together. Saves, password changes, replacements and erasure compare the loaded revision in their write transaction. A successful write generates a new revision. Broadcast messages prompt other tabs to check storage and carry no record contents. The transaction check still applies when messages are unavailable.

When a save conflicts, **Save encrypted copy** creates a separate backup from that tab’s contents, including its attachments. It does not merge the copies. An unsaved draft survives a lock in the same tab only. Download a copy before closing the tab or reloading. Explicitly resetting the app clears local data.

## Principles
- Use relational tables for structure and relationships.
- Keep custom field definitions separate from values.
- Reuse field IDs in sets and templates; do not duplicate values.
- Encrypt user-controlled content before persistence.
- Use stable IDs and versioned migrations.

## Core entities

| Entity | Purpose | Sensitive data |
|---|---|---|
| categories | Built-in and user-created groups | Encrypted names/descriptions |
| fields | Definitions and validation | Encrypted labels/options/help text |
| field_values | Current value per field | Encrypted value |
| sets / set_fields | Reusable field collections | Encrypted set metadata |
| form_templates | Reusable form layouts | Encrypted template metadata |
| documents | Attachments | Encrypted content and metadata |
| key_metadata | KDF settings and wrapped DEK envelopes | No raw keys or secrets |
| backup_metadata | Backup format/version | Non-secret metadata |

## Relationships
```text
categories 1—* fields 1—1 field_values
fields *—* sets
fields *—* form_templates
field_values *—* documents
```

Use join tables for many-to-many relationships. A field has one current value in the initial model. Repeatable histories (jobs, education, addresses) need a separate record-group model before implementation.

## Encryption and metadata
Encrypt all user-entered content consistently, not only fields marked sensitive. This includes labels, values, options, filenames, and document metadata where practical.

Keep only minimum technical metadata visible to SQLite: opaque IDs, relationships, sort order, timestamps, and encryption/version metadata. Randomized encryption does not support ordinary plaintext search; search decrypted values in memory after unlock.

## Integrity
- Enable SQLite foreign keys and define deletion behavior.
- Apply related updates/deletes transactionally.
- Version every schema and backup-format change.
- Validate backup data and relationships before restore.
- Never store passwords, recovery secrets, KEKs, or plaintext DEKs.
