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

## 3. Start Vite with the correct host argument

Open a separate PowerShell window:

```powershell
cd C:\third\pocket-folio
pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort
```

Keep this terminal running. This is the correct Vite command for this USB workflow:

`pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort`

**To stop Vite:** focus the Vite terminal, type `q`, then press Enter. If the Vite prompt is not accepting input, close that terminal window.

**Important:** Use `pnpm exec vite` exactly as shown. Do not add an extra `--` before `--host`. For example, `pnpm dev -- --host ...` can pass the separator through to Vite in this setup, leaving Vite bound only to IPv6 loopback (`[::1]`) and making the IPv4/ADB connection fail.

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

## Important behaviour and limitations

- Keep the USB connection, ADB reverse forwarding, and Vite process running while using the development server on the phone.
- This is a local development connection, not an independent offline deployment. If the PC/server is stopped or USB forwarding is removed, uncached development resources will not load.
- A service worker being registered does not prove that every app asset is cached. Verify offline behaviour separately using a production build and the app's complete asset-caching strategy.
- `http://localhost:5173` is a different browser origin from a LocalTunnel URL. Browser storage and installed-app data are isolated by origin. An app installed from the tunnel does not automatically share its vault with the localhost installation.
- Do not uninstall the old installation or clear browser/site storage until any vault data has been safely exported as an encrypted backup.
- The PC and phone maintain separate local vaults. Move data between them using Pocket Folio's encrypted backup export/import; there is no automatic sync.
- Never expose real vault data through a public tunnel for convenience. Use synthetic data while validating the development workflow.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `adb` is not recognised | Run `.\adb.exe` from the extracted Platform-Tools folder, or add that folder to PATH. |
| Device is `unauthorized` | Unlock the phone, accept the USB debugging prompt, then rerun `.\adb.exe devices`. |
| Phone says localhost did not send data | Confirm Vite is running, verify HTTP 200 on the PC, and check `.\adb.exe reverse --list`. |
| PC can reach `[::1]` but not `127.0.0.1` | Vite is listening only on IPv6 loopback. Restart with `pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort`. |
| Port 5173 is already in use | Stop the existing Vite process or choose another port and use that same port in both ADB reverse arguments and the phone URL. |

## Stop the session

Stop Vite by typing `q` and pressing Enter in its terminal (or close that terminal window). To remove USB forwarding:

```powershell
cd C:\platform-tools
.\adb.exe reverse --remove tcp:5173
```
