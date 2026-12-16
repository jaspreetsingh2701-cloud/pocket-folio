# Roadmap

## M0 — App foundation
- [ ] Create React + TypeScript + Vite app.
- [ ] Add Capacitor Android project.
- [ ] Set up lint, typecheck, tests, and CI.
- [ ] Build responsive navigation and design tokens.

**Done when:** the same app runs on Web and Android.

## M1 — Local vault and security
- [ ] Add IndexedDB and Android SQLCipher adapters.
- [ ] Implement DEK, AEAD, password wrapper, and recovery-key wrapper.
- [ ] Add vault setup, unlock, recovery, and lock lifecycle.

**Done when:** offline data is encrypted; wrong keys and tampering fail safely; recovery works.

## M2 — Core vault
- [ ] Categories and field CRUD.
- [ ] Custom fields, masking, reveal, copy, and search.
- [ ] Reusable sets and form templates.

**Done when:** users can manage and reuse information offline.

## M3 — Encrypted portability
- [ ] Define a versioned export format.
- [ ] Export encrypted records, attachments, and key wrappers.
- [ ] Validate and restore backups transactionally on both platforms.

**Done when:** a backup created on Web restores on Android and vice versa.

## M4 — Documents and profile export
- [ ] Encrypted attachments.
- [ ] One-page profile preview and PDF export.
- [ ] Large-file and storage-quota handling.

## M5 — Quality and release
- [ ] Unit, integration, component, and end-to-end tests.
- [ ] Security review, accessibility, and performance checks.
- [ ] Browser/device testing and Google Play release preparation.

## Working rules
Keep PRs small. Local vault and encrypted export/import are the initial scope; cloud sync is deferred. Use synthetic data only.
