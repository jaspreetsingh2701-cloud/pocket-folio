# Security

## Goal and limits
Encrypt vault data before local persistence and before writing an export file. No cloud service is part of the initial design.

This is a proposed design, not an audit or certification. Device compromise, malware, keylogging, coercion, and Web XSS while unlocked remain risks. Browser storage can be cleared or evicted.

## Device unlock

- Android uses a vault-specific, non-exportable Android Keystore AES-GCM key requiring strong biometric verification for each operation. A successful system prompt authorizes its cipher to protect or recover a random device secret. Android can invalidate this key when enrollment changes.
- The app imports the short-lived device secret into Web Crypto to protect a copy of the vault session key. Only the encrypted session, wrapped secret and nonce are persisted for native unlock. The vault password and recovery key do not cross the Capacitor bridge. Bridge logging is disabled on Android. A compromised running app can still access unlocked data.
- Web device unlock uses a passkey with the WebAuthn PRF extension. Device enrollment stores a protected credential separately from the live unlock key.
- Every fresh load of a vault requires authentication, including a browser refresh, a new tab and an offline launch. “Never” disables the idle timer only. The app removes legacy tab keys and activity timestamps when storage is available and never reads them to unlock. A page entering the back-forward cache is concealed and locked.
- The vault password and recovery options remain independent. Recovery, restore, reset and turning off Device unlock revoke local device access. Biometric credentials are excluded from vault exports.

## Keys
- Generate a random 256-bit DEK per vault.
- Encrypt records and attachments with reviewed AEAD (for example AES-256-GCM) and unique nonces.
- Derive a password KEK with Argon2id and a unique salt; use it to wrap the DEK.
- Generate a separate random recovery key. Derive a recovery KEK with HKDF-SHA-256 and vault-specific context; wrap the same DEK independently.
- Store encrypted wrappers and non-secret parameters only. Never store or transmit passwords, recovery secrets, KEKs, or plaintext DEKs.

Use established cryptographic libraries; never implement custom primitives or reuse nonces. Authentication failures must fail closed.

## Implemented crypto foundation (not a complete vault)
- `src/security/crypto.js` provides AES-256-GCM record encryption, authenticated record/vault context, DEK wrapping, and HKDF-SHA-256 recovery-key wrapping.
- Recovery keys are generated from 256 bits of secure randomness. Recovery wrapping uses a fresh 128-bit salt and vault-specific HKDF context.
- Envelopes are versioned. Authentication failures fail closed with generic errors.
- The mobile UI now requires vault setup or unlock before showing information. New vault setup imports existing local records into the encrypted repository, persists the descriptor only after recovery-key confirmation, then clears legacy plaintext stores and localStorage keys.
- `src/security/passwordKdf.js` derives a password wrapping key with Argon2id v1.3 (64 MiB, 3 iterations, parallelism 1), a fresh 16-byte salt, and a 256-bit output. It wraps/unwraps the DEK using the existing authenticated AES-GCM envelope. The versioned password envelope records only KDF parameters and salt, never the password or derived key.
- `src/security/vaultLifecycle.js` now composes the password and recovery wrappers into pending setup, recovery-key confirmation, password unlock, recovery-based password replacement, and an in-memory lockable session. The descriptor must not be persisted until recovery-key confirmation succeeds.
- `src/components/mobile/mobileDatabase.js` now provides encrypted repository APIs for vault descriptors and wallet/form/profile records. Records are encrypted with AES-GCM before IndexedDB writes; decryption and record-context validation happen on read. The vault descriptor can be saved only alongside a matching unlocked session, and encrypted writes are transactionally replaced after encryption completes.
- The mobile experience now reads and writes wallet, form, and profile records through the encrypted APIs after unlock. First-time setup encrypts existing local data before clearing the legacy plaintext copies. The old compatibility APIs remain for migration only; normal UI writes no longer call them. The session lock drops the module's reference to its `CryptoKey`; JavaScript cannot guarantee physical zeroization of all copies or revoke references already handed to callers.
- `exportEncryptedBackup()` creates a versioned JSON archive containing the vault descriptor and encrypted record envelopes; it validates the unlocked vault and record authentication before export. The archive contains ciphertext and wrapped-key metadata, not plaintext records or key material.
- `parseEncryptedBackup()` rejects malformed, unsupported, oversized, or structurally invalid archives. `restoreEncryptedBackup()` requires a session unlocked from the archive's own vault descriptor, authenticates every record before opening a write transaction, then replaces the active descriptor and encrypted records in one IndexedDB transaction.
- Manual and inactivity lock clear the active session and return to the password gate. Fresh installs default to five minutes. A user can select Never. If storage prevents saving at lock, the app keeps an encrypted draft in memory to retry after unlocking the same vault. Closing or reloading loses the unsaved draft.
- Verify the selected archive with its own password or recovery key before offering replacement. An existing vault requires confirmation. The descriptor and records commit in one IndexedDB transaction. Verify cross-device restoration on disposable data before release. Do not store real sensitive information or describe this build as a secure vault.

## Recovery
Show the recovery key once in a human-storable format with typo detection. Require confirmation that it was saved offline.

Recovery unwraps the DEK locally. The user can set a new master password, creating a new password wrapper for the same DEK. Losing both password and recovery key means permanent loss of access.

## Encrypted backup

Android disables system backup and explicitly excludes cloud backup and device transfer on Android 12 and newer. Keep a separate encrypted export before clearing app data, uninstalling or switching phones. The device-bound biometric key does not travel with the archive.

After a restore commits, the importing tab clears old session entries and asks other active tabs via BroadcastChannel to reload locked. Preferences survive a restore. Cancellation or a failed validation leaves the existing session intact. Cross-tab notification requires browser support and an active listener. Keep only one tab open during a restore to avoid concurrent edits.
The portable backup contains encrypted vault data, attachments, wrapped-key envelopes, and version/KDF metadata. It must not contain plaintext secrets or keys.

Version 3 adds a separately authenticated inventory of the export time, descriptor, version and ordered record IDs, nonces and binary flags. Individual encrypted records still authenticate their contents. Verification checks the whole archive before offering restore and shows counts without exposing field values. It does not establish freshness. An older valid file can still be selected.

Versions 1 and 2 lack this inventory. The app warns that missing records may be undetectable, including if an inventory was stripped and the version changed. Check totals against the source. Update the destination app before importing a version 3 file.

Recovery with the backup recovery key requires a new password for the restored vault. The original file keeps its original credentials. Save a new backup after recovery.

Reject malformed, unsupported, tampered, or unauthenticated files before changing local data. Restore transactionally and require confirmation before replacing an existing vault. Treat backup files as sensitive.

## Clipboard privacy

Use **Settings → Security → Clear clipboard** to choose Off, 15, 30, 60 or 120 seconds. The default is 30 seconds. Existing saved choices are preserved. The delay applies at copy time. Turning it off disables automatic cleanup of answer copies, including on lock. A recovery key copied with the app button always uses 15 or 30 seconds. Manual selections and clipboard history are outside the app's control.

The app tries to clear a managed copy when the delay expires or the vault locks, whichever comes first. If the app is backgrounded, it checks again on focus. Android marks the clip [sensitive](https://developer.android.com/privacy-and-security/risks/secure-clipboard-handling) and checks a random per-copy marker in its description before clearing. The bridge never returns clipboard text. The PWA keeps a temporary digest in memory to compare text, normalizing Windows line endings. Browsers cannot distinguish identical replacement text or guarantee an atomic check and clear. [Browser permissions](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API), closing or reloading the app, and operating system restrictions can prevent clearing. Avoid copying recovery keys on shared devices.

## Deploying the web policy

Build with `pnpm build`. The production preview applies the headers defined in [browserPolicy.ts](../scripts/browserPolicy.ts). For deployment, serve the vault on a dedicated HTTPS origin and apply `dist/_headers` to **all** responses, including public pages, the update page and the service worker. If your host ignores this file, copy the same rules into its HTTP configuration. Verify the actual responses with `curl.exe -I https://<host>/` and repeat for `/privacy.html`, `/refresh.html` and `/sw.js`. Check for CSP, frame denial, nosniff, no-referrer and the permissions policy. Retest after updating an installed offline copy.

The build also puts a CSP and referrer policy in HTML for local Android assets and offline documents. The [frame-ancestors directive](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) requires a response header. The HTML fallback alone cannot supply the full policy. Development mode uses Vite hot reload, so use preview for policy tests.

Scripts and workers load from the app origin. WebAssembly is enabled for local password derivation and OCR. Dynamic themes and print layouts still use inline styles. Blob and data URLs support local attachment handling. Keep third-party scripts and untrusted uploads off this origin. See the [OWASP CSP guide](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html).

## Platform safeguards
- **Web:** HTTPS in production, strict CSP, minimal dependencies, no third-party scripts or analytics with access to vault pages. Warn that browser data can be cleared.
- **Android:** app-private encrypted storage; protect optional device-local key access with Android Keystore. Never write plaintext attachments to shared storage.
- **Both:** mask sensitive values by default, lock after inactivity, clear decrypted state on lock, and avoid sensitive logs/crash reports.

## Release gate
Do not call the vault production-ready until key management and recovery receive independent review and tests cover wrong keys, tampering, recovery, key rotation, lock, backup/restore, migrations, and corruption. Verify plaintext never appears in databases, exports, logs, or crash output.
