# Local PWA development over USB (Windows + Android)

Use this workflow to open the Vite app on an Android phone directly from a Windows development machine. It uses USB port forwarding; no tunnel, public URL, cloud hosting, or deployment is required.

## Prerequisites

- Windows with the project installed
- Node.js and pnpm
- Android phone with Developer options and USB debugging enabled
- USB data cable
- Android SDK Platform-Tools (adb.exe)

Download Platform-Tools from the [official Android page](https://developer.android.com/tools/releases/platform-tools) and extract, for example, to \x60C:\platform-tools\x60.

## 1. Connect and verify the phone

Connect the phone by USB, unlock it, enable **USB debugging**, and accept the computer authorization prompt.

In PowerShell:

\x60\x60\x60powershell
cd C:\platform-tools
.\adb.exe devices
\x60\x60\x60

The device should appear with status \x60device\x60. If it says \x60unauthorized\x60, accept the prompt on the phone and run the command again.

## 2. Forward the Vite port over USB

Run:

\x60\x60\x60powershell
.\adb.exe reverse tcp:5173 tcp:5173
.\adb.exe reverse --list
\x60\x60\x60

The reverse-list output should include the TCP 5173 forwarding entry.

## 3. Start Vite with the correct host argument

Open a separate PowerShell window:

\x60\x60\x60powershell
cd C:\third\pocket-folio
pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort
\x60\x60\x60

Keep this terminal running.

**Important:** Use \x60pnpm exec vite\x60 exactly as shown. Do not add an extra \x60--\x60 before \x60--host\x60. For example, \x60pnpm dev -- --host ...\x60 can pass the separator through to Vite in this setup, leaving Vite bound only to IPv6 loopback (\x60[::1]\x60) and making the IPv4/ADB connection fail.

## 4. Verify the PC server

In another PowerShell window:

\x60\x60\x60powershell
Invoke-WebRequest http://127.0.0.1:5173 -UseBasicParsing
netstat -ano | findstr :5173
\x60\x60\x60

The request should return HTTP 200. The listener should be available on IPv4 (for example, \x600.0.0.0:5173\x60), not only \x60[::1]:5173\x60.

If the server is only listening on \x60[::1]\x60, stop it with Ctrl+C and restart it using the exact \x60pnpm exec vite\x60 command above.

## 5. Open the app on Android

In Chrome on the connected phone, open:

\x60\x60\x60text
http://localhost:5173
\x60\x60\x60

With ADB reverse active, the phone's localhost port 5173 is forwarded to the Vite server on the PC. Chrome treats localhost as a potentially trustworthy origin, allowing secure-context features such as service workers.

To install, use Chrome's menu and choose **Install app** or **Add to Home screen** if offered. The exact menu wording depends on Chrome and installability checks.

## Important behaviour and limitations

- Keep the USB connection, ADB reverse forwarding, and Vite process running while using the development server on the phone.
- This is a local development connection, not an independent offline deployment. If the PC/server is stopped or USB forwarding is removed, uncached development resources will not load.
- A service worker being registered does not prove that every app asset is cached. Verify offline behaviour separately using a production build and the app's complete asset-caching strategy.
- \x60http://localhost:5173\x60 is a different browser origin from a LocalTunnel URL. Browser storage and installed-app data are isolated by origin. An app installed from the tunnel does not automatically share its vault with the localhost installation.
- Do not uninstall the old installation or clear browser/site storage until any vault data has been safely exported as an encrypted backup.
- The PC and phone maintain separate local vaults. Move data between them using Pocket Folio's encrypted backup export/import; there is no automatic sync.
- Never expose real vault data through a public tunnel for convenience. Use synthetic data while validating the development workflow.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| \x60adb\x60 is not recognised | Run \x60.\adb.exe\x60 from the extracted Platform-Tools folder, or add that folder to PATH. |
| Device is \x60unauthorized\x60 | Unlock the phone, accept the USB debugging prompt, then rerun \x60.\adb.exe devices\x60. |
| Phone says localhost did not send data | Confirm Vite is running, verify HTTP 200 on the PC, and check \x60.\adb.exe reverse --list\x60. |
| PC can reach \x60[::1]\x60 but not \x60127.0.0.1\x60 | Vite is listening only on IPv6 loopback. Restart with \x60pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort\x60. |
| Port 5173 is already in use | Stop the existing Vite process or choose another port and use that same port in both ADB reverse arguments and the phone URL. |

## Stop the session

Stop Vite with Ctrl+C. To remove USB forwarding:

\x60\x60\x60powershell
cd C:\platform-tools
.\adb.exe reverse --remove tcp:5173
\x60\x60\x60
