# Android development on Windows

The native Pocket Vault APK includes the web app and Android integrations. The installed Chrome PWA has its own [installation and update guide](LOCAL_PWA_USB_DEVELOPMENT.md). Use a test vault in each. They have separate storage.

For signed APK and Play bundle builds, follow [Android release signing](ANDROID_RELEASE.md).

## Set up and install

Install [Android Studio](https://developer.android.com/studio) and use its SDK Manager to install Android SDK Platform 37.0, Build-Tools 37.0.0 and Platform-Tools. This checkout uses JDK 21 and Node 24. See the [Phase 1 phone checklist](PHASE_1_MOBILE.md) for the paired PWA and APK checks. Connect one unlocked phone over USB, enable USB debugging and accept the computer authorization prompt. Use the SDK location shown in Android Studio if it differs from the default below.

```powershell
Set-Location C:\third\pocket-folio
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
& $adb devices
java -version
pnpm install --frozen-lockfile
pnpm android:sync
```

Continue once sync succeeds and the phone is listed as `device`. Gradle's install task builds and installs the debug APK.

```powershell
Set-Location C:\third\pocket-folio\android
.\gradlew.bat :app:installDebug
```

Open the installed **Pocket Vault** Android app. The PWA and APK have separate local storage. Use a test vault and keep its password and recovery key. The APK runs without USB or a preview server once installed.

## Verify biometrics

1. Enroll a fingerprint or strong face unlock in Android settings. Open **Settings → Security → Device unlock** in Pocket Vault. Verify that an incorrect vault password does not start the prompt. Enter the correct password, then approve the Android prompt.
2. Choose **Settings → Lock vault → Unlock with biometrics**. Check that a successful scan opens the same vault. Android chooses from the enrolled sensors that support strong authentication. Some phones only qualify with a fingerprint.
3. Lock again. Choose **Use vault password** in the system prompt. Verify that cancellation leaves the vault locked and that the password still works.
4. With a saved test entry, close and reopen the app after a full process restart. A fresh Android WebView must require unlock. In **Security**, disable Device unlock, lock and confirm only password access and recovery are available.
5. Re-enable on a disposable vault and test a backup restore or password recovery. Device unlock should need setup again. If Android invalidates an existing biometric key after an enrollment change, unlock with the vault password and enable the feature again.

The Android APK uses [Android biometric authentication](https://developer.android.com/identity/sign-in/biometric-auth) and Android Keystore. The PWA has its own passkey setup. It requires browser and passkey provider support for the [WebAuthn PRF extension](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API/WebAuthn_extensions#prf). A biometric prompt can work for other sites while PRF is unavailable for the vault.

## Test encrypted backups

1. In a disposable vault, open **Settings → Data → Create backup**. Choose **Save to device**. Cancel the Android file picker and confirm that you can retry with the same backup.
2. Open **Restore from backup**, select the saved file and choose **Verify backup**. Check the totals and select **Done** to keep the current vault unchanged. On a fresh installation, start with **Restore a backup**.
3. Create another backup with an attachment larger than 256 KB. Choose **Share with another app**. Check the Android chooser and cancel once. Opening the chooser alone does not update the backup reminder.
4. Send the test file to a destination you control. Verify that the received file restores in a disposable vault and that the attachment opens. Keep the recovery key separate.

## Test the native calendar

Open **Schedule → Add event**. Give it a name, a future time and a reminder, then save it. Tap **Add to calendar → Phone calendar**. Check the draft, choose the alert and save in the calendar. Later changes to the vault entry do not sync to the calendar copy.

## Install your next change

Run the following from PowerShell with the same Android SDK settings. The repository includes the Android platform. Sync copies the new web build and updates native plugin metadata.

```powershell
Set-Location C:\third\pocket-folio
pnpm android:sync
if ($LASTEXITCODE -eq 0) {
  Set-Location android
  .\gradlew.bat :app:installDebug
}
```

For Android Studio, use `pnpm android:open` in the repository root after syncing and run the app on the selected device. To build without installing, run `.\gradlew.bat :app:assembleDebug` in the Android directory. The debug APK is at `android\app\build\outputs\apk\debug\app-debug.apk`.

## Troubleshooting

- **SDK location not found** — Set `ANDROID_HOME` to the SDK Manager's SDK location in the same PowerShell window. Verify `Test-Path "$env:ANDROID_HOME\platforms\android-37.0\android.jar"`.
- **No devices** — Check USB debugging and the phone's authorization prompt. Run `& $adb devices` again.
- **Old UI** — Repeat sync before installing. Rebuilding in Android Studio alone can reuse an older web build.
- **Signature mismatch** — Keep the installed vault until you have an encrypted backup. Use the original signing key to update in place.
