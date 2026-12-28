# Android release builds

Use Node 24.24+, the pinned pnpm, JDK 21 and Android SDK Platform 37.0 with Build-Tools 37.0.0. Start with the [development setup](ANDROID_DEVELOPMENT.md). Debug builds and PWA installs need no signing credentials.

## Build and test without release secrets

From a clean, full-history checkout of the reviewed commit, run in PowerShell.

```powershell
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
pnpm install --frozen-lockfile
pnpm android:test-signing
pnpm android:release
```

The JDK tests create and remove a disposable key. The build refreshes Capacitor, checks the release metadata and cleans the Android app build directory before producing unsigned APK and AAB files in `android/app/build/outputs/unsigned`. Keep previous signed outputs elsewhere. To run the full signing test locally, set `$env:TEST_ANDROID_RELEASE = '1'` before rerunning `pnpm android:test-signing`, then remove that variable. **Discard those test packages** and rebuild before real signing.

Bump `package.json` for a new version. Ensure the build number exceeds the last published one, including after an override. Use `POCKET_VAULT_BUILD` or the workflow's build input for a higher code when necessary. See [release versioning](../README.md#release-versioning).

## Choose the key once

Reuse the existing upload key if this application is already registered. For a new app only, create a key outside the checkout on a trusted machine. Keep a protected backup and store passwords separately. Never put a production key, encoded keystore or password in source control, command arguments or a Vite variable.

```powershell
$key = Join-Path $HOME 'pocket-vault-upload.p12'
if (Test-Path -LiteralPath $key) { throw 'Use the existing key or choose a new path.' }
keytool -genkeypair -storetype PKCS12 -keystore $key -alias upload -keyalg RSA -keysize 3072 -validity 10000
keytool -list -v -keystore $key -alias upload
```

Record the certificate SHA-256 fingerprint independently. For this PKCS12 example the store and key passwords are the same. Review [Android app signing](https://developer.android.com/studio/publish/app-signing) before enrollment. Play can sign distributed APKs with a different key from your upload key. Use the signed APK for direct testing and the AAB for Play. Keep debug, direct and Play tests on separate devices or profiles. Never uninstall a vault to work around a signature mismatch.

## GitHub release workflow

Select **internal** for test builds or **production** for reviewed releases. The [readiness check](HELP_AND_LEGAL.md#configure-a-release) runs before building and before the signing step. Configure separate environments and keys for each channel. Internal signing uses `android-internal` and production uses `android-release`. The following instructions use production as the example. Substitute the internal environment and its own credentials for testing. Never share the production key with the internal environment.

1. Configure the [GitHub environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) named `android-release` to allow only `main`. Require reviewer approval where available. If environment protections are unavailable, sign locally.
2. Set the environment variable `ANDROID_CERT_SHA256` to the expected certificate fingerprint. Add environment secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_STORE_PASSWORD` and `ANDROID_KEY_PASSWORD`. Use the environment scope only. To transfer the keystore using an authenticated GitHub CLI without printing it, run `[Convert]::ToBase64String([IO.File]::ReadAllBytes($key)) | gh secret set ANDROID_KEYSTORE_BASE64 --env android-release`.
3. After the main CI checks pass, open **Actions → Android release → Run workflow** on `main`. Leave the build input blank for automatic numbering. Review the commit and version before approving. The build job signs a test copy with a disposable key. A separate runner signs the original unsigned files with the configured key. PRs only run the disposable test.
4. Download the **PocketVault-android** artifact within seven days. Keep the matching R8 mapping private for crash investigation. Verify the checksums after extracting, then complete the [physical-device checklist](PHASE_1_MOBILE.md), including an in-place upgrade with synthetic data. No automatic publishing or Play upload occurs.

## Local signing alternative

After the unsigned build, load credentials only in a trusted signing session. Use the same fingerprint and alias as above. Run the signer directly so package installation and Gradle never receive the passwords.

```powershell
# Match the channel used for the unsigned build above. Signing defaults to production.
$env:POCKET_VAULT_CHANNEL = 'internal'
$env:ANDROID_KEYSTORE_PATH = $key
$env:ANDROID_KEY_ALIAS = 'upload'
$env:ANDROID_CERT_SHA256 = Read-Host 'Expected certificate SHA-256'
try {
  $env:ANDROID_STORE_PASSWORD = Read-Host 'Store password' -MaskInput
  $env:ANDROID_KEY_PASSWORD = $env:ANDROID_STORE_PASSWORD
  node scripts/sign-android.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Signing failed. Do not distribute existing files.' }
} finally {
  Remove-Item Env:ANDROID_STORE_PASSWORD, Env:ANDROID_KEY_PASSWORD -ErrorAction SilentlyContinue
}
Get-ChildItem android/app/build/outputs/signed
```

Use PowerShell 7 for masked input. For a separate key password, prompt for it independently. The signer checks the release identity and signatures and produces versioned APK and AAB files, `mapping.txt` and `SHA256SUMS`. Compare `Get-FileHash -Algorithm SHA256` for each file with its recorded hash. Rebuild before retrying with a different version or replacing an existing signed directory.
