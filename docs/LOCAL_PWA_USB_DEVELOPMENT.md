# Local PWA development over USB (Windows + Android)

Use this workflow to open the Vite app on an Android phone directly from a Windows development machine. It uses USB port forwarding; no tunnel, public URL, cloud hosting, or deployment is required.

## Prerequisites

- Windows with the project installed
- Node.js and pnpm
- Android phone with Developer options and USB debugging enabled
- USB data cable
- Android SDK Platform-Tools (adb.exe)

Download Platform-Tools from the [official Android page](https://developer.android.com/tools/releases/platform-tools) and extract, for example, to `C:\platform-tools`.

## 1. Connect and verify the phone

Connect the phone by USB, unlock it, enable **USB debugging**, and accept the computer authorization prompt.

In PowerShell:

```powershell
cd C:\platform-tools
.\adb.exe devices
```

The device should appear with status `device`. If it says `unauthorized`, accept the prompt on the phone and run the command again.

## 2. Forward the Vite port over USB

Run:

```powershell
.\adb.exe reverse tcp:5173 tcp:5173
.\adb.exe reverse --list
```

The reverse-list output should include the TCP 5173 forwarding entry.

## 3. Serve the installed app

Keep the port that your phone already uses for Pocket Vault. The examples use 5173. If you installed from 5174, change every occurrence of 5173 to 5174. The two ports have separate vaults.

Stop any running dev server on this port with Ctrl+C. In PowerShell run the following commands.

```powershell
Set-Location C:\third\pocket-folio
pnpm build
pnpm exec vite preview --host 127.0.0.1 --port 5173 --strictPort
```

Wait for a successful build before starting preview. Keep preview running until the phone reports **Ready offline**. To update an existing installation, repeat these steps and reopen the installed app while connected.

For live development, use a separate port with its own ADB forwarding and test vault. Running the development server on the installed app's port retires its offline cache.

```powershell
C:\platform-tools\adb.exe reverse tcp:5180 tcp:5180
pnpm exec vite --host 127.0.0.1 --port 5180 --strictPort
```

## 4. Verify the PC server

In another PowerShell window:

```powershell
Invoke-WebRequest http://127.0.0.1:5173 -UseBasicParsing
netstat -ano | findstr :5173
```

The request should return HTTP 200. The listener should be available on IPv4 (for example, `0.0.0.0:5173`), not only `[::1]:5173`.

If the server is only listening on `[::1]`, stop it using `q` followed by Enter in the Vite terminal (or close that terminal), then restart it using the exact command above.

## 5. Open the app on Android

In Chrome on the connected phone, open:

```text
http://localhost:5173
```

With ADB reverse active, the phone's localhost port 5173 is forwarded to the Vite server on the PC. Chrome treats localhost as a potentially trustworthy origin, allowing secure-context features such as service workers.

To install, use Chrome's menu and choose **Install app** or **Add to Home screen** if offered. The exact menu wording depends on Chrome and installability checks.

## If the installed app stays on its logo

Keep the installation and site data intact. Close Pocket Vault, start the production preview and USB forwarding on the original port, then open `http://localhost:5173/refresh.html` in the same Chrome profile on the phone. This address loads the current app files from preview while keeping the vault on the same origin. If you expected an existing vault and see **Create your vault**, check the hostname, port and browser profile before doing anything else.

## Check offline readiness

1. In Pocket Vault, open **Settings → App**. Wait for **Ready offline**. The wallet is cached first. Document scanning downloads separately in the background. **Ready offline** includes both.
2. If the previous version still appears, close Pocket Vault and its Chrome tabs, then reopen while connected. Wait for the new version to finish installing.
3. Unplug the cable. Close the app and reopen it from the home screen to check that it launches.
4. Keep an encrypted backup outside the browser. If the browser evicts the offline files, reconnect and repeat the production preview steps.

## Check navigation, reminders and device unlock

- On a cold launch from the installed icon, expect the system startup screen followed by the vault. The full branded splash remains visible when opening the browser version. If Chrome still shows the previous system icon, keep the same installation and check [Chrome’s manifest update process](https://web.dev/articles/manifest-updates).
- Open Search, a card, More actions and Schedule. Use the Android Back gesture once per layer. The event editor closes first, followed by Schedule, the card and Search. Back at Home may leave the app.
- Choose **Add card → Choose a template → Doctor** and fill Address. In **More actions → Schedule**, select **Use Address**. Save a test event and reopen it from **Home → Schedule**.
- Tap **Change location → Open Google Maps**. Select a place and use **Share → Copy link**. Return to Pocket Vault and tap **Paste from Maps** or paste the link manually. Tap **Use this location**, save and reopen the event to verify the change. Opening Maps shares the search with Google.
- Choose **Add to calendar** and check the Google Calendar or Outlook draft. The native Android build also offers **Phone calendar**. For a file, choose **Download .ics**. Verify the reminder time and save in your calendar. Each option sends the event details outside the vault when used. Later edits do not sync. Saving in Pocket Vault alone does not contact a provider or create a system alarm.
- Duplicate a card and choose **View card**. Check that it opens the copy. In **Settings → Personalization**, check the spacing between sections in both themes.
- To test device unlock, go to **Settings → Security → Device unlock**, enter the vault password and complete the passkey prompts. Lock the vault and choose **Unlock with device**. The browser and authenticator must support passkeys with PRF. Keep the password and recovery key available.

## Native Android app

See [Android development](ANDROID_DEVELOPMENT.md) for SDK setup, APK installation, biometric unlock and the phone calendar.

## Important behaviour and limitations

- `http://localhost:5173` is a different browser origin from a LocalTunnel URL. Browser storage and installed-app data are isolated by origin. An app installed from the tunnel does not automatically share its vault with the localhost installation.
- Do not uninstall the old installation or clear browser/site storage until any vault data has been safely exported as an encrypted backup.
- The PC and phone maintain separate local vaults. Move data between them using Pocket Vault's encrypted backup export/import; there is no automatic sync.
- Never expose real vault data through a public tunnel for convenience. Use synthetic data while validating the development workflow.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `adb` is not recognised | Run `.\adb.exe` from the extracted Platform-Tools folder, or add that folder to PATH. |
| Device is `unauthorized` | Unlock the phone, accept the USB debugging prompt, then rerun `.\adb.exe devices`. |
| Phone says localhost did not send data | Confirm Vite is running, verify HTTP 200 on the PC, and check `.\adb.exe reverse --list`. |
| PC can reach `[::1]` but not `127.0.0.1` | Vite is listening only on IPv6 loopback. Restart with `pnpm exec vite preview --host 127.0.0.1 --port 5173 --strictPort`. |
| Port 5173 is already in use | Stop the existing Vite process or choose another port and use that same port in both ADB reverse arguments and the phone URL. |

## Stop the session

Stop Vite by typing `q` and pressing Enter in its terminal (or close that terminal window). To remove USB forwarding:

```powershell
cd C:\platform-tools
.\adb.exe reverse --remove tcp:5173
```
