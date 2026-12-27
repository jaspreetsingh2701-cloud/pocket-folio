# Pocket Vault mobile release check

Use a disposable profile and synthetic data. The installed Chrome PWA and the Android APK have separate vaults. Each browser profile, hostname and port also has its own storage. Keep a verified encrypted backup outside the app. Never clear app data, uninstall a working copy or overwrite a personal vault during these tests.

## Prepare Windows

Use Node 24, the pinned pnpm version and Android Platform-Tools. The APK also needs JDK 21 and Android SDK Platform 37.0 with Build-Tools 37.0.0. Install them from Android Studio's SDK Manager. Use the actual SDK path if it differs. Connect one unlocked phone with USB debugging enabled and accept the authorization prompt.

```powershell
Set-Location C:\third\pocket-folio
git status -sb
git rev-parse --short HEAD
node --version
pnpm install --frozen-lockfile
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
if (!(Test-Path $adb)) { $adb = 'C:\platform-tools\adb.exe' }
& $adb devices
```

Stop if setup failed or the phone isn't listed as `device`. Record the commit above with each result.

## A. Installed Chrome PWA

Use the original port. The following example assumes 5173. Stop an existing server on that port before starting preview.

```powershell
& $adb reverse tcp:5173 tcp:5173
pnpm build
if ($LASTEXITCODE -eq 0) { pnpm exec vite preview --host 127.0.0.1 --port 5173 --strictPort }
```

1. Open [localhost:5173](http://localhost:5173/) in Chrome on the phone and install from the menu if needed. For an existing installation, use [refresh.html](http://localhost:5173/refresh.html) in the same profile. Close all app windows and matching tabs and reopen. Keep the server connected during the update.
2. If you unexpectedly see setup, stop and check the address and profile. An update should preserve your test vault. Keep your password ready. The first launch with older session metadata may ask you to unlock.
3. Wait for **Settings → App → Ready offline** before disconnecting USB. Stop preview with Ctrl+C. Turn on airplane mode, launch from the icon and repeat the shared tests below. Restore connectivity for external apps.
4. On the PWA, check **Settings → Security → Device unlock**. A provider without passkey PRF support should leave password access available.

## B. Native Android APK

Reconnect USB and use the preparation commands in the same PowerShell session. Check that Java reports 21 and the SDK file exists. The standalone Platform-Tools download alone cannot build an APK.

```powershell
Set-Location C:\third\pocket-folio
java -version
Test-Path "$env:ANDROID_HOME\platforms\android-37.0\android.jar"
pnpm android:sync
if ($LASTEXITCODE -eq 0) {
  Push-Location android
  try {
    .\gradlew.bat :app:testDebugUnitTest :app:installDebug
  } finally {
    Pop-Location
  }
}
```

Open Pocket Vault from the launcher and check **Settings → App** says app files are installed. Unplug USB. No preview server is needed. Keep the original signing key for an upgrade. If installation reports a signature conflict, stop and keep the installed copy.

## Launch gate on the phone

Use both apps unless marked otherwise. Use a test vault such as "Test household" with one related card, a private detail, a checked list item and a synthetic image larger than 256 KB.

| Check | Expected result | PWA | APK |
| --- | --- | --- | --- |
| Fresh install and update over a previous test version | One launch screen, correct icon and theme, no frozen launch. Existing records survive upgrade. | [ ] | [ ] |
| Cold start offline | After a full process restart, existing vault asks for authentication. Unlock, edit a card offline, close and reopen. Verify the edit. | [ ] | [ ] |
| Device Back and gestures | From a sheet, nested editor and search, each Back dismisses one level. Unsaved input survives returning from More options. | [ ] | [ ] |
| Auto-lock and privacy | On a fresh vault confirm five minutes. Return before five minutes and again after the timeout. Check Lock when backgrounded, app switcher privacy cover and manual lock. Wrong password reveals no data. | [ ] | [ ] |
| Device unlock | Try cancel and password fallback. On APK test fingerprint and strong face where supported, restart and disable. On PWA check passkey setup or the unsupported message. | [ ] | [ ] |
| Quick save and Paste several | Paste from the real keyboard, correct a type, keep duplicate lines, save privately and verify after unlock. | [ ] | [ ] |
| List and navigation | Drag a checked item by its handle, scroll outside the handle, use a category, rotate and reload. Order and checks persist. | [ ] | [ ] |
| Reminders and calendar | Reschedule an item across midnight. Cancel an external calendar draft, then save a second draft and check its actual reminder and time zone. Verify Maps handoff. | [ ] | [ ] |
| Attachments and scanner | Preview a photo and PDF, scan a synthetic document offline, cancel camera or picker once and retry. Check rotation and large text. | [ ] | [ ] |
| Backup handoff | Cancel saving and sharing once. Retry the same encrypted file. On APK check chooser cancellation never records a completed save. | [ ] | [ ] |
| Cross-restore on disposable profiles only | Restore a PWA archive in the APK and an APK archive in the PWA. Verify both profiles, private details, attachment contents, related cards, lists and reminders. Check password and recovery-key paths. | [ ] | [ ] |
| Negative restore | Wrong password, damaged archive and cancellation leave the destination intact. Restored vault requires fresh device unlock setup. | [ ] | [ ] |
| Storage pressure | Use the app slider on test data. Check the error and retry. If a locked vault warns about an unsaved draft, keep the app open, unlock, free space and retry. Closing or reloading loses an in-memory draft. | [ ] | [ ] |
| Accessibility and interruptions | TalkBack, large text, dark mode, split screen or tablet, switching apps during a picker. No clipped actions or private text on the locked screen. | [ ] | [ ] |

Record the phone model, Android and Chrome/WebView versions, commit, failed step and observed outcome. Use only synthetic screenshots. Stop rollout on any lost data, inability to unlock or restore, private data exposure or repeatable startup failure.

## Automation

Run from the repo root with port 4173 free. The [test register](E2E_TEST_CASES.md) lists each browser scenario. Android bridge simulations exercise UI branches. They do not verify hardware authentication.

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm audit --prod
pnpm exec playwright install --only-shell chromium firefox webkit
pnpm build
pnpm exec playwright test
```

For Android instrumentation use an **empty emulator only** with personal devices disconnected. Connected Android tests can install or remove packages. CI uses a disposable Android 15 emulator.

```powershell
pnpm android:sync
if ($LASTEXITCODE -eq 0) {
  Push-Location android
  try {
    .\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:connectedDebugAndroidTest
  } finally {
    Pop-Location
  }
}
```

- [Backup staging tests](../android/app/src/test/java/com/pocketfolio/app/BackupStagingTest.java) cover binary boundaries, missing, malformed, repeated and incomplete chunks, invalid destinations, stale files and retries.
- [Android app tests](../android/app/src/androidTest/java/com/pocketfolio/app/VaultAppTest.java) cover launcher identity, file sharing scope, calendar drafts, bundled startup, Back and native plugin calls.
- [Detailed Android instructions](ANDROID_DEVELOPMENT.md) and [USB PWA troubleshooting](LOCAL_PWA_USB_DEVELOPMENT.md) cover additional setup and device checks.
