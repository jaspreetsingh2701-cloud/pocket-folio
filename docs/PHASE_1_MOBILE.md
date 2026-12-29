# Pocket Vault physical phone test plan

Use this guide to test the **installed Chrome PWA** and the **native Android app (APK)** on a real Android phone from Windows. Start with [setup](#1-prepare-windows-and-the-phone), run [PWA](#2-install-or-update-the-pwa) and [APK](#3-install-or-update-the-android-apk) installation separately, then use the [shared checklist](#5-test-both-installed-apps). Finish with [backup and recovery](#6-verify-backup-restore-and-recovery) and [sign-off](#8-record-the-result).

> **Use disposable vaults and invented data.** Restore and reset affect every profile in the destination vault. A test profile inside a personal vault is unsafe for these tests. Never uninstall, clear storage or replace a personal vault. Keep a verified encrypted backup outside the app before any update. Use a spare phone or an isolated Android user for destructive and migration checks.

The APK and Chrome keep separate vaults. Chrome also separates data by profile, protocol, host and port. For upgrades reuse the original address and Android signing key. For a fresh PWA test you can use a separate unused port. Record the address. An empty vault at a different address does not prove data loss.

## 1. Prepare Windows and the phone

Use PowerShell in one window. Install Node 24, the project’s pinned pnpm and [Android Platform-Tools](https://developer.android.com/tools/releases/platform-tools). The APK also needs JDK 21, Android SDK Platform 37.0 and Build-Tools 37.0.0. Use Android Studio → SDK Manager to install those components. ADB alone is enough for the USB connection.

1. On the phone enable Developer options → USB debugging. Use a data cable, unlock the phone and accept the authorization prompt on a trusted PC.
2. Connect one physical Android phone. The commands use `-d` to target the USB device. Verify the intended device before installing anything.
3. Run the following from the checkout you want to test. For a release run use the latest merged `main` or the exact candidate commit. If Git reports local changes, record them before testing.

```powershell
Set-Location C:\third\pocket-folio
git status -sb
git rev-parse --short HEAD
node --version
pnpm --version
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw 'Dependency install failed' }

if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = $env:ANDROID_SDK_ROOT }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
if (-not (Test-Path $adb)) { $adb = 'C:\platform-tools\adb.exe' }
if (-not (Test-Path $adb)) { $adb = (Get-Command adb.exe -ErrorAction Stop).Source }
& $adb devices -l
& $adb -d get-state
if ($LASTEXITCODE -ne 0) { throw 'Check USB authorization and connect one phone' }
& $adb -d shell getprop ro.product.model
& $adb -d shell getprop ro.build.version.release
& $adb -d shell dumpsys package com.android.chrome | Select-String 'versionName='
& $adb -d shell dumpsys webviewupdate | Select-String 'Current WebView package'
```

Expect `device`. For `unauthorized`, accept the phone prompt. For `offline` or missing devices, reconnect, check the cable and USB driver, then repeat setup. Keep serial numbers out of bug reports. Repeat setup after opening a new PowerShell window.

## 2. Install or update the PWA

Set `$port` to the port of the existing **test** installation. These examples use 5173. For a new isolated origin, choose an unused port and use it on the phone too. Stop any development server using that port. Running a development build there can retire the offline cache.

```powershell
$port = 5173
pnpm build
if ($LASTEXITCODE -ne 0) { throw 'Web build failed' }
& $adb -d reverse "tcp:$port" "tcp:$port"
if ($LASTEXITCODE -ne 0) { throw 'USB forwarding failed' }
& $adb -d reverse --list
Write-Host "Phone URL http://localhost:$port/"
Write-Host "Update URL http://localhost:$port/refresh.html"
pnpm exec vite preview --host 127.0.0.1 --port $port --strictPort
```

Keep preview running. In a second PowerShell window, use `(Invoke-WebRequest http://127.0.0.1:5173/ -UseBasicParsing).StatusCode` with the chosen port. Expect 200.

- [ ] **Fresh install.** Open [localhost:5173](http://localhost:5173/) on the phone in regular Chrome. Use the printed URL if the port differs. In Chrome’s menu choose Install app or Add to Home screen → Install. Open from the icon. Verify a standalone window without the address bar.
- [ ] **Session privacy.** With a disposable vault and auto-lock set to Never, refresh the browser tab and open a second tab. Both must require unlock. Repeat offline in the installed PWA after it reports Ready offline. Reopen the native app after a force stop and verify that password or enrolled biometrics are required. Restore your preferred idle timeout.
- [ ] **Existing installation.** With USB and preview active, close all matching tabs and app windows. Open [refresh.html](http://localhost:5173/refresh.html) in the same Chrome profile on the original port, close the tab and relaunch from the icon. Keep Chrome site data intact. If setup appears unexpectedly, stop and check the origin and profile before creating anything.
- [ ] Follow [test data setup](#4-create-a-repeatable-test-vault) if needed. Open **Settings → App**. Wait for **Ready offline. You can disconnect the USB cable.** A “Wallet ready offline” message alone means scanner assets may still be missing.
- [ ] Stop preview with Ctrl+C. Run the commands below before unplugging. Enable airplane mode, close the app and reopen from the icon. Unlock, read an attachment, scan a sample and save an edit. Reopen again to check persistence. Restore connectivity before testing external apps.

```powershell
& $adb -d reverse --remove "tcp:$port"
& $adb -d reverse --list
```

For a stale screen or missing offline assets, reconnect and repeat this section. Chrome can update launcher metadata separately. Record an old icon or duplicate splash without uninstalling as a first response. See [USB troubleshooting](LOCAL_PWA_USB_DEVELOPMENT.md).

## 3. Install or update the Android APK

Reconnect USB and confirm `& $adb -d get-state` returns `device`. This builds a **debug APK** with bundled web assets. If SDK Manager shows a different SDK location, assign that exact directory to `$env:ANDROID_HOME` before these commands.

```powershell
Set-Location C:\third\pocket-folio
java -version
Write-Host "SDK $env:ANDROID_HOME"
if (-not (Test-Path "$env:ANDROID_HOME\platforms\android-37.0\android.jar")) {
  throw 'Install Android SDK Platform 37.0 or correct ANDROID_HOME'
}
if (-not (Test-Path "$env:ANDROID_HOME\build-tools\37.0.0\aapt2.exe")) {
  throw 'Install Android SDK Build-Tools 37.0.0'
}
$package = 'com.pocketfolio.app'
& $adb -d shell pm path $package
pnpm android:sync
if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed' }
Push-Location android
try {
  .\gradlew.bat :app:testDebugUnitTest :app:assembleDebug
  if ($LASTEXITCODE -ne 0) { throw 'Gradle build or JVM tests failed' }
} finally {
  Pop-Location
}
```

If `pm path` printed an APK path, an installation already exists. Verify it is your disposable test copy. For an upgrade, record a known card, attachment and list item first. The update must preserve them. Install only after a successful build.

```powershell
$apk = Resolve-Path '.\android\app\build\outputs\apk\debug\app-debug.apk'
& $adb -d install -r $apk.Path
if ($LASTEXITCODE -ne 0) { throw 'Install failed. Keep the existing app and check signing/version.' }
& $adb -d shell dumpsys package $package | Select-String 'versionName=|versionCode='
& $adb -d shell am start -W -n "$package/.MainActivity"
```

- [ ] Check **Settings → App** shows **App files are installed on this device.** Disconnect USB. The APK needs no preview server. Repeat the offline checks from section 2.
- [ ] For a reproducible cold start, reconnect USB after saving test edits and run the commands below. Expect authentication before any vault content. Repeat manually after rebooting the phone.
- [ ] On a signing conflict or version downgrade, stop. Obtain a matching, upgradable build. A debug upgrade cannot validate the signed release upgrade path. Repeat with the actual distribution candidate on a dedicated test device before launch.

```powershell
& $adb -d shell am force-stop $package
& $adb -d shell am start -W -n "$package/.MainActivity"
```

Use Android Settings → Apps → Pocket Vault → App info to distinguish the APK from the Chrome installation if the icons look identical. See [Android development](ANDROID_DEVELOPMENT.md).

## 4. Create a repeatable test vault

Use distinct passwords and recovery keys for the two disposable vaults. Keep each recovery key separately offline. Avoid real documents, names, credentials or contact details. Create the following in each app before comparing them.

| Fixture | Sample |
| --- | --- |
| Two profiles | `Test A` and `Test B`, with the same card title but different values |
| Vault marker | A detail containing `FROM-PWA` or `FROM-APK` to identify the archive source |
| Cards | ID with a private field, Career with an earlier role, one custom card, a related card and an expiry date |
| List | Two entries with the same text, one checked, one with a note, two categories and a linked reminder |
| Files | A synthetic photo larger than 256 KB, a small PDF and a printed sample with a future date for scanning |
| Schedule | An appointment crossing midnight, a place and a separate reminder |

Record expected values and counts privately. For a fresh install test, choose the empty wallet once and add cards manually. For an upgrade, keep the existing fixtures and verify the original values before adding new ones.

## 5. Test both installed apps

Run each row in both apps. Mark **P** for pass, **F** for fail, **B** for blocked, or **N/A** with a reason. Leave untested rows blank. Record defects by ID in section 8. Do the destructive cases last.

### Startup, authentication and privacy

| ID | Action and expected result | PWA | APK |
| --- | --- | --- | --- |
| A01 | Fresh launch shows the correct name, wallet icon and one splash. No freeze, clipped controls or duplicate splash. Create a vault, reject mismatched recovery confirmation, then confirm and choose starter cards. | [ ] | [ ] |
| A02 | Update in place with saved test data. Confirm old profiles, settings, private values and files still open. An existing vault must never silently reset. | [ ] | [ ] |
| A03 | Close completely and relaunch offline, then reboot and repeat. Require authentication. Edit offline and reopen. Edits survive. Reconnect and check again. | [ ] | [ ] |
| A04 | Settings → Lock vault. Reject a wrong password without displaying data. Check password visibility toggles, masking after backgrounding and successful password unlock. | [ ] | [ ] |
| A05 | Set Auto-lock to five minutes and disable Lock when backgrounded for this check. Return after one minute, leave again without interacting and return after five minutes total. The first tap cannot extend an expired session. | [ ] | [ ] |
| A06 | Enable Lock when backgrounded. Switch apps, use the phone lock screen and return. Require fresh authentication. Verify Back and history cannot uncover data. Repeat with a file picker and check for a safe retry. | [ ] | [ ] |
| A07 | Enable Hide when backgrounded and Hide again after 15 seconds. Reveal a private answer. Verify timed masking and inspect Recents for readable data. Record any exposure with the phone model. | [ ] | [ ] |
| A08 | Settings → Security → Device unlock. Wrong vault password cannot start setup. Use the correct password, cancel the prompt, then retry. Lock, authenticate, restart, disable the feature, lock again and confirm password access still works. | [ ] | [ ] |
| A09 | Chrome PWA only. With a compatible passkey provider, complete setup and unlock. Cancel once. If PRF is unavailable, verify useful guidance and working password fallback. Record unsupported hardware separately from a successful passkey run. | [ ] | N/A |
| A10 | APK only. Test a strong fingerprint and eligible face unlock where available. Try cancellation and Use vault password. On a spare device only, test an enrollment change. If the key is invalidated, require the password and enroll again. | N/A | [ ] |
| A11 | In Settings → Security → Clear clipboard, check the 30-second default on a fresh install. Choose 15 seconds, copy a test answer, keep the app active and allow access. Check expiry. Repeat with a manual lock, and with a different copy before expiry. Only the original answer should clear. Deny access and verify feedback. | [ ] | [ ] |
| A12 | Copy a disposable recovery key using the button. Verify the warning and check clearing after 30 seconds even with answer clearing Off. Repeat a timed answer copy with the app in the background, then return after expiry. Check for a masked clipboard preview on supported Android keyboards when using the APK. Keep clipboard history out of screenshots. | [ ] | [ ] |

### Concurrent edits in the PWA

Use two Chrome tabs on the same origin with synthetic data. The APK stores a separate vault.

- [ ] Unlock both tabs. Save Company in Career in the first tab. Check the second tab shows **Vault updated · Review**. Choose **Load latest** and verify Company.
- [ ] Repeat with a new Company, but enter Employee ID in the older tab before reloading. Confirm that saving pauses. Choose **Save encrypted copy** and check Downloads.
- [ ] Choose **Review my edits**, lock and unlock. The conflict must still be visible. Only after saving the copy, choose **Load latest → Discard and reload**. Unlock the vault again and confirm the newer Company remains.
- [ ] On a separate disposable installation, verify and restore the copy to check Employee ID. Restoring a copy replaces the whole destination vault.

### Everyday use and phone layout

| ID | Action and expected result | PWA | APK |
| --- | --- | --- | --- |
| U01 | Switch profiles with same-named cards. Check Home, Search, recent files and All details for isolation. Reject duplicate profile names. Lock and reopen the selected profile. | [ ] | [ ] |
| U02 | Create from a template, start blank and create a quick list. Rename, duplicate and open the copy. Editing the copy must not change the original. | [ ] | [ ] |
| U03 | Add related cards using a copied template and a blank start. Check parent plus related details, favourites, hide/show empty fields, transfer, cancel deletion, archive, recycle bin and restore. | [ ] | [ ] |
| U04 | Pin three cards, try a fourth, cancel replacement, then choose a replacement. Drag All cards by its handle. Check movement feedback, scrolling and saved order after restart. | [ ] | [ ] |
| U05 | Quick save a phone number, correct the suggested type, edit its name and make it private. Paste several lines, including duplicates and blanks. Correct invalid input without losing other lines. Verify values and masking after unlock. | [ ] | [ ] |
| U06 | Enter invalid email, reversed dates and overlapping career dates. Verify validation, then correct them. Add an employment gap note. Check education fields, expiry dates and document expiry view. | [ ] | [ ] |
| U07 | Check duplicate list items independently. Ticking keeps order stable. Edit notes, create categories with icons, move one item across categories, drag a checked item and scroll outside the handle. Verify after restart. | [ ] | [ ] |
| U08 | Test no results, matching search, returning to the same query and All details. Check sensitive values start masked. Create a set, review, include a private detail only with confirmation, copy with labels and clear the selection. | [ ] | [ ] |
| U09 | Select only a few fields for PDF export. Check excluded answers and unselected file details are absent from preview and output. Confirm file-only selections disappear when attachments are excluded. Treat exported PDFs as readable documents. | [ ] | [ ] |
| U10 | Switch card and compact layouts, light/dark themes and wallet colors. Check Home, Search, All cards and lists. Try long profile names, larger text, reduced motion, TalkBack, an open keyboard and split screen or rotation where supported. Check action reachability and contrast. | [ ] | [ ] |
| U11 | Back gestures from a sheet, nested editor, search, full card and settings dismiss one level at a time. Check drafts survive opening More options. Cancel destructive dialogs without changes. | [ ] | [ ] |
| U12 | Add, rename and remove a test category. Open Help, Terms, Privacy and Contact before and after unlock, including offline. A contact draft must omit vault contents. Close without sending. | [ ] | [ ] |

### Files, schedule and interruptions

| ID | Action and expected result | PWA | APK |
| --- | --- | --- | --- |
| F01 | Attach a photo and PDF to one detail. Verify the attachment indicator, preview, zoom, swipe, download, cancel share and reopen. Remove one file only. No blocked blank tab or loss of the other file. | [ ] | [ ] |
| F02 | Deny then allow camera access, cancel selection and retry. Try an unsupported file. Scan the synthetic document offline, correct text and expiry, confirm and save. Repeat to check duplicate handling and review before update. | [ ] | [ ] |
| F03 | Create, reschedule and delete an appointment. Check overlap, timezone and a midnight boundary. Link a reminder to the second duplicate list item. Edit it, cancel deletion and verify the correct item remains linked. | [ ] | [ ] |
| F04 | Search a place, return from Maps and paste a shared link or enter an address. Check invalid links, denied clipboard access and the final saved destination. | [ ] | [ ] |
| F05 | Add to calendar. PWA offers external calendar drafts or a calendar file. APK also offers Phone calendar. Cancel once, then save a test event with a near-term alert. Verify the actual notification, local time and location in the calendar. Remove the test event there afterward. | [ ] | [ ] |
| F06 | Settings → Storage. When quota is available the default is one third, maximum one half, and a selected limit cannot fall below usage. Test refresh and denied persistence. Delete a disposable large file only after confirmation. | [ ] | [ ] |
| F07 | Use a disposable quota-limited environment for storage errors. Verify a clear error, draft retention, lock, password retry and successful save after freeing space. If the app warns of an in-memory draft, keep it open. Never fill the phone deliberately. Mark blocked if unavailable. | [ ] | [ ] |

Saving an appointment in Pocket Vault alone does not schedule an OS alarm. Confirm the alert in the calendar. Later changes to the vault and external calendar are independent.

## 6. Verify backup, restore and recovery

**Create both source archives before replacing either test vault.** Confirm the source, destination and recorded markers before each replacement. An encrypted `.pfolio` file is the recovery copy. A PDF cannot restore a vault.

| ID | Action and expected result | PWA | APK |
| --- | --- | --- | --- |
| B01 | Settings → Data → Create backup → Save to device. Cancel the picker where available, then retry. Save both originals with distinct names and verify nonzero sizes in Files. Keep a separate copy outside the phone. | [ ] | [ ] |
| B02 | Share with another app. Cancel, then retry to a destination you control using test data. Verify the received archive. Opening the Android chooser alone must not count as a completed save. Check backup reminders. | [ ] | [ ] |
| B03 | Add a marker after export. Try a wrong archive password, invalid recovery key, unrelated JSON, a truncated **copy** of the archive and Cancel at replacement confirmation. The post-export marker and current unlock method must survive each attempt. | [ ] | [ ] |
| B04 | On Chrome, open two unlocked tabs at the same test origin. Restore the same vault in the first tab. The other must return to unlock and stay locked after refresh. Repeat with a different disposable vault. The importing tab should display the restored profiles. | [ ] | N/A |
| B05 | Restore the original PWA archive into the APK using the source password. Restore the original APK archive into the PWA using the source recovery key. Use Settings → Data → Restore from backup → Verify backup → Restore this backup. Set a new password for recovery-key restores. Compare both profiles, markers, related cards, private values, image/PDF contents, lists and reminders with the source. | [ ] | [ ] |
| B06 | After replacement, lock and cold-start. Require the restored vault’s credentials. Old device unlock must be unavailable until enabled again. Check the destination’s discarded marker is absent. Repeat offline. | [ ] | [ ] |
| B07 | On test data only, lock and choose Forgot your password. Reject a wrong recovery key, then use the right key and a new password. Verify the old password fails, the new one opens intact records, and a new backup restores. | [ ] | [ ] |
| B08 | Verify both originals without restoring. Compare profile, card (including related), file and form totals. Tap Done. Confirm the marker added after export is intact. On a fresh test installation, choose Restore a backup and recover directly. | [ ] | [ ] |
| B09 | On a copy of a version 3 file remove one complete unattached card record. Verification must stop before replacement. A genuine version 1 or 2 archive should display a warning about possible missing records. | [ ] | [ ] |
| B08 | On a dedicated second Android device or clean test user, check OS transfer and automatic restore where available. A fresh APK must not inherit the original vault or its device unlock. Verify manual encrypted import still works. Record blocked if a transfer test is unavailable. | N/A | [ ] |
| B09 | **Last, disposable installations only.** Reset appearance and confirm records remain. Cancel erasure, then verify wrong password or missing confirmation blocks it. After verifying backups, erase the test vault with the required password and RESET. Expect fresh setup, locked stale tabs and no access to old test records. | [ ] | [ ] |

## 7. Troubleshooting and cleanup

| Symptom | Safe next action |
| --- | --- |
| No USB connection | Unlock the phone, accept authorization, check the USB data cable and run `& $adb devices -l` again. |
| Old UI, unexpected setup or two splashes | Check app type, original port and browser profile. Reconnect forwarding and preview, then use the update URL. Keep the vault intact. |
| Offline launch or scan fails | Reconnect to preview on the original port, wait for full offline readiness and retry after closing the app. Record the exact status. |
| Android build fails | Check Java 21, SDK paths and installed components. Platform-Tools alone cannot compile the APK. For a signature mismatch, keep the installed app and obtain a consistently signed build. |
| Unlock or restore fails | Preserve both archives. Check source credentials and storage. Stop testing on that vault if records are missing. Never share passwords, recovery keys, raw logs or archives in a bug report. |

Stop preview, remove the temporary ADB reverse rule if still present and turn off USB debugging when finished. Leave verified backups intact. See [Android ADB commands](https://developer.android.com/tools/adb) and [Android backup behavior](https://developer.android.com/identity/data/autobackup) for platform details.

## 8. Record the result

Copy this table into private test notes. Use one row per failure or blocked case. Include build commit, device model, Android, Chrome and WebView versions, date, test origin or APK variant and signing channel. The app’s version label alone may be identical across builds.

| Date / build | Device / OS | PWA or APK | Case | Result | Expected vs observed, retry steps and issue link |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

- [ ] Both variants passed offline restart, unlock, data isolation and cross-restore with synthetic records.
- [ ] The signed upgrade preserved existing records and the actual phone’s supported authentication methods were checked.
- [ ] Failures were fixed and retested. Blocked or unsupported cases have a reason and an owner. Remove all personal information from any evidence.
- [ ] No unresolved data loss, unintentional transfer, privacy exposure, lock failure, broken recovery or repeatable startup freeze. Any of these blocks release.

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
