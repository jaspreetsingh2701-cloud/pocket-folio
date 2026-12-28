# Help, contact and legal pages

The mobile wallet links to **Terms**, **Privacy** and **Help & contact** before unlock. After unlock use **Settings → Help & legal**. The desktop sidebar opens **Help & support** in a separate tab.

## Configure a release

Edit [config/product.json](../config/product.json). This file is bundled into the app. Keep it public and free of credentials.

| Field | Value |
| --- | --- |
| `appName` | Keep Pocket Vault in sync with the installed app identity. |
| `publisher` | Approved provider name. |
| `supportEmail` | Monitored mailbox for all five topics. |
| `website`, `privacyUrl`, `termsUrl` | Public HTTPS site and distinct policy and terms addresses. |
| `revision` | Change this ISO date (YYYY-MM-DD) whenever legal text or provider details change. |
| `privacyApprovedRevision`, `termsApprovedRevision` | Set each to the current revision only after that document is approved. Empty or older dates leave it in draft. |

Run `pnpm release:check` to check production or `pnpm release:check internal` to preview warnings. The check validates configuration and approval dates locally. It cannot verify ownership, mailbox delivery, URL availability or legal compliance. Test those separately.

| Channel | How to build | Diagnostics and checks |
| --- | --- | --- |
| Development | `pnpm dev` | Development tools available. No release gate. |
| Internal | `pnpm build` or `pnpm android:release` with the default environment | Reports missing details, retains error messages and removes debug logs. |
| Production | Set `$env:POCKET_VAULT_CHANNEL = 'production'` in PowerShell before the same build commands. | Fails on incomplete settings. Removes console calls and debugger statements. |

Use `Remove-Item Env:POCKET_VAULT_CHANNEL` after testing. Keep internal builds off the public PWA origin. Check Settings → App for the build environment. Native debug APKs always display Debug.

## Replace the placeholder

Until a valid support mailbox is configured, contact links leave the recipient blank. Once configured, they use the same address in the app, privacy policy, terms and public contact page.

Choosing a topic opens a mail draft with a fixed subject. The user writes and sends the message in their email app. Pocket Vault does not attach device details, logs or vault records. Check all five topics on a phone with a mail app and verify the address remains readable on a device without one.

## Review before publishing

- Replace the generic publisher name with the legal provider identity. Confirm the provider's contact and address details, intended age group, launch regions and store listing.
- Check hosting logs, the web font provider, email handling and retention against actual provider settings. Confirm request handling, local deletion, Android backups and any cross-border processing. Check each new SDK or data flow before shipping it.
- Review the policy and terms with counsel for the launch regions, including local rights, complaint routes, legal bases, consumer protections, applicable law and any required consent. The links do not record consent.
- Confirm both approval dates match the current revision. Verify that no placeholder or draft label remains. Rebuild the app and the public pages together.
- Compare the release against [Google Play's User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) and the Play Console Data safety answers.

## Build and check the public pages

```powershell
pnpm build
pnpm exec vite preview --host 127.0.0.1 --port 5173 --strictPort
```

Open [Privacy Policy](http://127.0.0.1:5173/privacy.html) or [Help](http://127.0.0.1:5173/help.html) without unlocking a vault. The build generates six standalone HTML files in `dist`. They share the in-app content and need no JavaScript or external assets.

| File | Purpose |
| --- | --- |
| `privacy.html` | Privacy Policy |
| `terms.html` | Terms & Conditions |
| `contact.html` | Questions, feedback, problems, privacy requests and security concerns |
| `delete-data.html` | Local deletion, retention and external copies |
| `security.html` | Security and recovery |
| `help.html` | Frequently asked questions |

Publish all six together on an approved HTTPS host. Serve the files directly before any single-page app fallback. Verify the live privacy URL in a signed-out browser and use it in the store listing. Local preview addresses are for testing only.

Run `pnpm android:sync` before building the APK to include the latest copy.
