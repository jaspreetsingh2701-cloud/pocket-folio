# Pocket Vault

[![CI](https://github.com/jaspreetsingh2701-cloud/pocket-folio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jaspreetsingh2701-cloud/pocket-folio/actions/workflows/ci.yml)
<!-- coverage-badges:start -->
![Unit line coverage](https://img.shields.io/badge/unit_lines-48.62%25-orange)
![Vitest tests](https://img.shields.io/badge/Vitest-239_passed-brightgreen)
<!-- coverage-badges:end -->

[Coverage reports and thresholds](docs/COVERAGE.md) · Refresh the unit badges with `pnpm test:coverage`.

**Your information. Your device. Your control.**

A privacy-first vault for storing and reusing personal and professional information.

## Decisions
- One React + TypeScript codebase for Web and Android (Capacitor).
- Local-first and usable offline; encrypt data before local persistence.
- A master password unlocks the vault; a separate recovery key restores it.
- No cloud, accounts, backend, or automatic sync in the initial release.
- Transfer data between devices with encrypted export/import.

## Technology
React, TypeScript, Vite, Capacitor, encrypted IndexedDB records and Android Keystore for native biometric unlock.

## Documentation
- [Product](docs/PRODUCT.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md)
- [Security](docs/SECURITY.md) · [Design system](docs/DESIGN_SYSTEM.md)
- [Technology](docs/TECH_STACK.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md)
- [Install or refresh the PWA](docs/LOCAL_PWA_USB_DEVELOPMENT.md) · [Build and test Android](docs/ANDROID_DEVELOPMENT.md) · [Wallet test checklist](docs/WALLET_UPDATES_TEST_CHECKLIST.md)
- [Help pages, contact email and legal review](docs/HELP_AND_LEGAL.md)

## Status
Mobile supports local vault creation, unlock, encrypted backup export and restore. Test with synthetic data while device verification is in progress.

## Branding and upgrades

Run `pnpm run assets` after editing the plain wallet artwork in `scripts/wallet.png` or the card pattern in `src/components/mobile/rosette.svg`. The generator exports the launcher icons, splash artwork and separate background pattern. The leather stays plain in every theme.

Pocket Vault keeps the original Android application ID, PWA ID, storage keys and encrypted backup format so existing installations can upgrade in place. Keep using the same origin and import existing `.pfolio` files as usual.

## Release versioning

Set `version` in `package.json` once per release (major.minor.patch). Run `pnpm build` for web or `pnpm android:sync` before Gradle. Both Settings and Android use the generated `version.json`. The offline cache gets a separate ID on every build.

Publish from full-history `main` builds. The default Android version code is the commit count, which can repeat across branches. For shallow checkouts or a second publication from the same commit, set `$env:POCKET_VAULT_BUILD = '501'` in PowerShell (example only). Always use a higher code than the last published build, including after an override.

In **Settings → App**, web and PWA users can check the server without reloading. Android shows the installed package details, a Google Play link for Play installs or in-place upgrade guidance for direct APKs. Copy app information includes only the displayed release details.

Run `pnpm release:check` before a public release. Builds default to internal testing. See [production configuration](docs/HELP_AND_LEGAL.md#configure-a-release) and [Android signing](docs/ANDROID_RELEASE.md) for channel selection and approval steps.

## Run and test

For a fresh checkout, run `pnpm install --frozen-lockfile`. Use `pnpm dev` for local development, `pnpm test` for automated tests and `pnpm build` for a production build.

For phone testing, follow the [PWA guide](docs/LOCAL_PWA_USB_DEVELOPMENT.md) or the [Android guide](docs/ANDROID_DEVELOPMENT.md). The Android project is already included. Run `pnpm android:sync` before `pnpm android:open` to refresh bundled web assets.

The Android app uses the shared React interface and encrypted IndexedDB records. Android Keystore protects optional biometric unlock. Native database migration remains separate.

**Privacy:** Use synthetic data only. Never commit personal information, vault files, passwords, or keys.
