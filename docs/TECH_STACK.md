# Technology Stack

| Area | Choice |
|---|---|
| UI | React + TypeScript |
| Build | Vite |
| Android | Capacitor |
| Styling / routing | Tailwind CSS, React Router |
| State / forms | Zustand, React Hook Form, Zod |
| Web storage | IndexedDB + Dexie |
| Android storage | SQLite + SQLCipher |
| Cryptography | Web Crypto + reviewed libraries |
| KDF / recovery | Argon2id, HKDF-SHA-256 |
| Native key protection | Android Keystore (optional biometric unlock) |
| Tests | Vitest, React Testing Library, Playwright |
| CI | GitHub Actions |

## Security decisions
Use a random 256-bit DEK per vault. Wrap it independently with a password-derived KEK and a recovery-key-derived KEK. Encrypt records and attachments with authenticated encryption and unique nonces.

Generate the recovery key randomly, show it once, and ask the user to store it offline. It restores the vault if the master password is lost.

## Data portability
No backend, cloud account, or automatic sync in the initial release. Web and Android share a versioned encrypted export/import format. Validate backups before transactional restore.

## Implementation notes
Verify package maintenance, security history, licenses, and Web/Capacitor compatibility before choosing libraries. Browser storage can be cleared; Android SQLCipher and Keystore require native configuration and device testing.
