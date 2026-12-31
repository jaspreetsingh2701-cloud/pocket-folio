# Android launch review

Use a disposable vault with fictional names and documents. Keep the installed release and its data separate from test builds. A debug APK is for testing only.

## Reproduce locally

Run from the repository root in PowerShell with Node, pnpm and the Android SDK available. Set JAVA_HOME to the Android Studio JBR or an equivalent JDK.

```powershell
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright test --project=chromium
pnpm exec playwright test --project=visual
pnpm exec cap sync android
Push-Location android
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest
Pop-Location
adb devices
```

Visual baselines are for Windows. For an Android test, substitute the serial of a disposable emulator in the next block. The native tests assume a fresh install.

```powershell
$serial = 'emulator-5554'
adb -s $serial install -r android/app/build/outputs/apk/debug/app-debug.apk
adb -s $serial install -r -t android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb -s $serial shell am instrument -w com.pocketfolio.app.test/androidx.test.runner.AndroidJUnitRunner
```

## Checks on the release candidate

- [ ] Start setup. The original five cards are selected. Grocery list is optional. Try Grocery only and an empty wallet.
- [ ] Create two profiles. Try duplicate names with different case and whitespace. Check a 30-character name and a 31-character name. The configurable limits live in `src/components/mobile/fieldLimits.ts`.
- [ ] Export a test backup. Cancel a profile deletion and try a wrong password. Delete one profile with the correct password, reopen, and check the other profile and its files. The final profile cannot be deleted here. An existing backup can still contain the deleted profile.
- [ ] In Personalization, switch between English, Hindi, Spanish, French, Urdu and Arabic. Lock and reopen. Check narrow screens, large text, right-to-left navigation, filenames and phone numbers. Saved content must stay unchanged. Review untranslated strings with native speakers before release.
- [ ] Choose a different voice language. Confirm the recognizer uses it and that an unavailable on-device model allows typing. Language selection does not install speech models.
- [ ] Open Career, dismiss the tip, and create a linked card from the menu. Use Copy template and verify that answers are blank. Confirm the overview shows the parent and linked records. Open All profile details from the menu for the full profile.
- [ ] Confirm the existing card artwork is unchanged. Check that Scan, Continue filling, and the redundant employer action are absent.
- [ ] In Plans, check that only Free is active. Premium and AI Pro have no purchase action.
- [ ] Preview a PDF with masked test values and an image. Open Android Print, cancel, retry, then choose Save as PDF. Inspect the saved file independently. Verify only the selected data appears. An exported PDF is outside the vault.
- [ ] Check that switching apps hides vault content in Android Recents. Test lock, unlock, reboot and offline reopen on a physical phone.

## Store gate

Run `pnpm release:check production` before signing. Resolve the publisher, support address, public policy URLs and approval checks in the product configuration with confirmed release details. A passing debug build alone is insufficient for submission.
