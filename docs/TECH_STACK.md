# Technology Stack

## Selected direction

| Layer | Technology | Notes |
|---|---|---|
| UI | React + TypeScript | Shared Web and Android UI |
| Build | Vite | Web build pipeline |
| Android packaging | Capacitor | Packages the same web app for Google Play |
| Styling | Tailwind CSS | Responsive design tokens |
| Routing | React Router | Shared routes |
| State | Zustand | Small application state |
| Forms | React Hook Form + Zod | Forms and validation |
| Web persistence | IndexedDB + Dexie | Browser-local encrypted records |
| Android persistence | SQLite + SQLCipher | App-private encrypted database |
| Cryptography | Web Crypto + reviewed crypto library | AEAD, HKDF, Argon2id |
| Native key protection | Android Keystore via reviewed Capacitor integration | Device-local biometric unlock |
| Backend candidate | Supabase | Auth, Postgres metadata, ciphertext storage only |
| Tests | Vitest, React Testing Library, Playwright | Unit, component, end-to-end |
| CI | GitHub Actions | Lint, typecheck, tests, build |

## Security and recovery decisions

- Generate a random 256-bit DEK per vault.
- Wrap the DEK with a KEK derived from the master password using Argon2id.
- Generate a separate random 256-bit recovery key. Derive a recovery KEK using HKDF-SHA-256 with vault-specific context and wrap the same DEK independently.
- Show the recovery key once, require confirmation, and instruct users to store it offline.
- Never store or transmit the master password, recovery key, KEK, or plaintext DEK.
- Use authenticated encryption with unique nonces and versioned envelopes.
- Account authentication is separate from vault unlock and recovery.

## Synchronization

Use optional E2EE synchronization. Clients encrypt before upload and decrypt after download. Backend stores ciphertext, opaque IDs, wrapped key envelopes, and minimal revision/version metadata only. Use optimistic concurrency, idempotent operations, tombstones, and explicit same-record conflict resolution.

Supabase is a backend candidate, not a security boundary. Configure strict row-level authorization and test it. Do not rely on Row Level Security as a substitute for client-side encryption.

## Package selection policy

Before implementation, verify current stable versions, platform compatibility, maintenance/security history, transitive dependencies, license, and build requirements. Select only maintained Capacitor plugins with clear native key/biometric behavior. Do not assume browser and Android storage or key protection have equivalent guarantees.

## Platform caveats

- WebCrypto is available in secure contexts (HTTPS/localhost); Argon2id requires a reviewed implementation supported by the browser build.
- Browser storage can be cleared or evicted; provide encrypted export/restore and clear warnings.
- Android SQLCipher and Keystore integration require native configuration and device testing; Capacitor's WebView is not itself a secure vault.
- Biometrics are optional and device-local; never use biometric data as an encryption key.
- E2EE sync does not prevent server-side deletion, denial of service, or metadata exposure.
