# Database Design

## Principles

- Use relational tables for user-defined structure and relationships.
- Do not add SQL columns for every custom field.
- Store field definitions separately from field values.
- Reuse field IDs in sets and form templates; never duplicate the value merely because it appears in another collection.
- Encrypt user-controlled content at rest.
- Use stable opaque IDs (UUID or equivalent) rather than relying on row order.
- Use migrations for every schema change.

## Core entity model

```mermaid
erDiagram
  CATEGORIES ||--o{ FIELDS : contains
  FIELDS ||--o{ FIELD_VALUES : has
  SETS ||--o{ SET_FIELDS : contains
  FIELDS ||--o{ SET_FIELDS : referenced_by
  FORM_TEMPLATES ||--o{ FORM_TEMPLATE_FIELDS : contains
  FIELDS ||--o{ FORM_TEMPLATE_FIELDS : referenced_by
  DOCUMENTS ||--o{ FIELD_DOCUMENTS : linked
  FIELD_VALUES ||--o{ FIELD_DOCUMENTS : linked

  CATEGORIES {
    text id PK
    blob encrypted_name
    int sort_order
    int created_at
    int updated_at
  }
  FIELDS {
    text id PK
    text category_id FK
    blob encrypted_definition
    int is_sensitive
    int sort_order
    int created_at
    int updated_at
  }
  FIELD_VALUES {
    text id PK
    text field_id FK
    blob encrypted_value
    blob nonce
    int key_version
    int updated_at
  }
  SETS {
    text id PK
    blob encrypted_definition
    int created_at
    int updated_at
  }
  SET_FIELDS {
    text id PK
    text set_id FK
    text field_id FK
    int sort_order
  }
  FORM_TEMPLATES {
    text id PK
    blob encrypted_definition
    int created_at
    int updated_at
  }
  FORM_TEMPLATE_FIELDS {
    text id PK
    text template_id FK
    text field_id FK
    blob encrypted_override
    int sort_order
  }
  DOCUMENTS {
    text id PK
    blob encrypted_metadata
    blob encrypted_content
    blob nonce
    int key_version
  }
  FIELD_DOCUMENTS {
    text field_value_id FK
    text document_id FK
  }
```

This is a logical model, not a final SQLite schema. Exact columns, indices, constraints, and ciphertext envelope depend on implementation choices.

## Tables

### categories
Stores built-in and user-created categories. Suggested fields:
- id
- encrypted name/description where required by the privacy policy
- built-in identifier (non-sensitive technical enum, if needed)
- sort order
- created/updated timestamps
- deleted timestamp or equivalent soft-delete metadata if undo is supported

### fields
Stores the custom field definition:
- id
- category_id
- encrypted label, help text, placeholder, dropdown options and other user-defined metadata
- field_type (technical enum)
- is_sensitive
- is_required
- validation configuration (encrypted if it contains user-defined content)
- sort order
- timestamps

Built-in field types: text, multiline, number, email, phone, date, currency, dropdown, checkbox, address, sensitive_text, and document reference.

### field_values
Stores the value for a field. Initial design supports a single current value per field; repeatable record groups need a separate model before they are enabled.
- id
- field_id (unique for single-value fields)
- encrypted_value
- nonce / ciphertext envelope
- key_version
- updated_at

The database must not store plaintext sensitive values. Consider encrypting all user-entered values consistently rather than relying solely on a sensitivity flag.

### sets and set_fields
A set is a named reusable collection. set_fields is a many-to-many join table with a unique constraint on (set_id, field_id) and explicit sort order.

### form_templates and form_template_fields
A template references existing vault fields and can also contain standalone questions. The full model should distinguish a vault-field reference from an independent question; do not force standalone questions into the fields table unless the product explicitly saves them to the vault.

### documents and field_documents
Documents are encrypted before persistence. Large file handling should avoid loading unbounded files into memory. Store attachment associations in a join table. Document metadata such as filename and MIME type should be encrypted where practical.

## Additional tables to plan

- app_settings: non-secret preferences (theme, timeout setting).
- vault_metadata: schema/format version and vault initialization state.
- key_metadata: KDF salt/parameters, wrapped DEK envelopes, key version and recovery metadata; never the raw master password or plaintext DEK.
- form_submissions: optional locally saved submission snapshots, encrypted.
- backup_metadata: backup format version and integrity information.

## Security and query considerations

Randomized AEAD encryption prevents ordinary plaintext search and sorting. Initial search can decrypt selected field values in memory after unlock, or use carefully evaluated blind indexes for narrowly scoped search requirements. Do not introduce deterministic encryption casually. Avoid plaintext search indexes for sensitive content.

Keep only the minimum technical metadata visible to SQLite. Field labels and values may reveal sensitive information and should be encrypted or otherwise minimized.

## Referential integrity

- Enable SQLite foreign keys.
- Define deletion behavior deliberately.
- Deleting a field should remove or archive its value and clean up set/template references in a transaction.
- Deleting a category should require a clear move/delete policy for its fields.
- Deleting a document should remove association rows and securely remove its stored representation as far as the platform permits.

## Repeatable information

Future employment history, education history, addresses, and family contacts should use record groups:
- record_group_definitions
- record_group_instances
- record_group_fields

This avoids creating many unrelated fields and supports repeated structured entries. Implement before exposing repeatable groups in the UI.
