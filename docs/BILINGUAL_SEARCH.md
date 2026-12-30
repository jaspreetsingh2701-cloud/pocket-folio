# English and Hindi search

Use **Language** on the lock screen, Home, Search or in Settings → Personalization. App language and voice search language are separate choices. They apply to this device, including the locked screen. Changing language does not rename existing cards, fields, notes, profiles or files. Legal pages remain in English.

## Privacy and compatibility

- Tap the microphone after unlocking. Review the transcript before searching. Retry, type instead or dismiss the sheet. Audio and queries are not saved by Pocket Vault.
- Android uses the on-device recognizer on Android 12 or newer when available. The PWA requires local speech recognition and an installed language pack. English tries en-IN then en-US in the browser. Hindi uses hi-IN. Missing support or denied permission leaves typing available. No cloud recognizer or automatic model download is used.
- Deploy the generated permissions policy with the app. Only the same origin can use the microphone. Keep other origins blocked.
- Search uses local phrase and synonym matching. It understands common English, Hindi and Romanized Hindi phrases. It does not translate arbitrary names, transcribe files or answer open-ended questions.
- The active profile is the default. Submit a family query with Enter or tap All profiles. Confirmation allows a title and expiry preview for that search only. Changing the query resets consent. Passwords and private field values are excluded from matching.

## Regression checks

```powershell
pnpm test
pnpm build
pnpm exec playwright test voice-search --project=chromium
pnpm test:visual
pnpm exec cap sync android
Set-Location android
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest
```

Run connected instrumentation only on a disposable emulator with test data. See the physical device checklist for installation and backup precautions.

```powershell
.\gradlew.bat :app:connectedDebugAndroidTest
```

### Device acceptance

1. Install the current build. Use sample profiles with different saved passport numbers and a Travel card containing Dubai. Keep real secrets out of test recordings.
2. Switch the interface to Hindi, keep speech in English, lock and reopen. Check the name and saved values are unchanged. Reverse the languages and check both layouts.
3. With the language pack installed, use airplane mode. Try “Find my passport”, “Find Dubai travel”, “मेरा पासपोर्ट दिखाओ” and “परिवार के पासपोर्ट”. Verify preview before submission. Type “mera passport dikhao”.
4. Cancel the family prompt, then retry and accept. Check only matching labels and dates appear. Edit the query, go back and lock. Confirm the other profile is no longer visible.
5. Deny microphone access. Check typing works. Try a missing language pack. Start a new recording and use Back, switch apps or lock the device. Confirm capture stops and a late result cannot reopen the sheet.
6. Check the installed PWA offline after the first load. Confirm locked pages have no mic button. Test both themes, narrow phone, tablet and desktop. Browser automation simulates speech responses and cannot validate hardware or transcription quality.
