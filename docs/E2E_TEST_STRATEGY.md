# Pocket Vault regression strategy

See [test coverage](COVERAGE.md) for Vitest, React Testing Library, Chromium and Android line measurements, baseline results, local commands and the CI thresholds.

The [Playwright suite](../e2e/) uses the production bundle. [GitHub CI](../.github/workflows/ci.yml) runs Chromium, a portable subset in Firefox and WebKit, and Windows Chromium screenshot comparisons alongside the Node tests. It runs on PRs targeting main, pushes to main, manual dispatch and the daily schedule at 02:17 UTC on the default branch. Branch protection still determines which checks are required for merging.

See the [individual cases and commands](E2E_TEST_CASES.md) for the current list by file and browser. The register below includes both automated coverage and release targets.

See the [mobile release checklist](PHASE_1_MOBILE.md) for the APK, Android 15 emulator, PWA and device steps. CI compiles the production web bundle into a debug APK, runs JVM tests and installs the app and test APKs on an empty emulator. The instrumented run must report a nonzero successful test count.

## Run locally

Use Node 24 for both Capacitor and browser work and the pnpm version pinned in package.json. The Windows checkout uses the following PowerShell commands.

```powershell
Set-Location C:\third\pocket-folio
pnpm install --frozen-lockfile
pnpm exec playwright install --only-shell chromium firefox webkit
pnpm build
pnpm test:e2e
pnpm test:cross-browser
pnpm test:visual
```

Run the commands one at a time and resolve any failure before continuing. Rebuild after changing app code. Leave port 4173 free. The runner starts and stops Vite preview automatically. These tests use disposable profiles and never need your real vault or a connected phone.

- Run critical journeys with `pnpm exec playwright test --project=chromium --grep @critical`.
- Reproduce a failure with `pnpm exec playwright test --project=chromium e2e/cards.spec.ts --workers=1`. For headed debugging install the full browser with `pnpm exec playwright install chromium`, then add `--debug`.
- Use `pnpm exec playwright test --list` to see every selected case by platform. The full matrix is `pnpm exec playwright test` on Windows. Linux and macOS contributors should run the functional projects and use the Windows CI job for image comparisons.
- Verify code quality with `pnpm lint`, `pnpm typecheck` and `pnpm test`.

### Visual review

Screenshots use a fixed locale, time zone, reduced motion, viewport and pinned Chromium build. Only synthetic post-setup screens in [visual.spec.ts](../e2e/visual.spec.ts) have PNG baselines. The Windows runner compares the wallet, Career, card menu, dark settings, narrow compact Home and Search, the narrow list and item menu, plus desktop and tablet Overview and dark split views. It fails on missing images or more than 0.2% changed pixels. No snapshots are updated automatically.

Review diffs in `test-results/` or the three-day CI artifact. Check for clipped names, hidden controls, spacing, wrong themes and unexpected text. If the design change is intentional, regenerate the affected case on Windows, for example `pnpm exec playwright test --project=visual --grep U02 --update-snapshots=changed`, inspect each image, then rerun without the update flag and commit only approved baselines. Use `--update-snapshots=missing` for new screens. Never upload complete browser profiles, traces, recovery screens, or backups.

The most serious failures are losing access, losing saved work, exposing a private answer, and reporting a successful backup that cannot be restored. Test these before polishing screenshots. Passing tests reduce risk. They cannot guarantee a defect-free vault.

## Critical journeys

The following five risks drive the critical Chromium suite. Restore failure cases are split into B02 and B03. Session locks and attachment handling also have critical cases.

1. **V01** Create a disposable vault, confirm the recovery key, choose ID and Career, save a unique answer, lock, reject a wrong password and unlock with the right one. Reopen and check the exact saved answer.
2. **V02** Recover a populated vault with its recovery key. Cancel once and try an invalid key before succeeding. Confirm the new password works, the old one fails and the existing details and attachment still open. Check that device unlock needs re-enrollment.
3. **B01** Export two profiles with a related card, list, private detail and attachment. Restore into a second, isolated browser profile. Compare the relationships, list positions and attachment bytes. Try an invalid file and cancel replacement in a populated destination. Reopen it and confirm its original content survived.
4. **P01** Wait for offline readiness, close the browser, stop the server, reopen the same temporary profile and unlock offline. Edit a card, restart again and read it back. Verify the lock screen appears before any private content.
5. **S01** Fill the configured storage allowance, attempt a save and verify the draft survives the error. Free space, retry, reopen and find exactly one new record. Simulate a browser quota failure separately from the app allowance.

Use the shared setup helpers and keep each case runnable alone. The app exposes a non-sensitive save state so reload tests can wait for the relevant encrypted write. These checks verify completed saves. Closing a process while a write is pending can still lose the most recent edit.

## Coverage boundaries

The register below describes the target scenarios for each family. A passing spec covers its individual named assertions. The following work stays open.

- **Real devices** — Native Android Keystore, enrolled fingerprint and face, system Back, sharing targets, calendar acceptance, install, real launcher and process eviction still require hardware. Browser tests simulate passkey PRF availability, permission denial, install events, visibility changes and target failures.
- **Desktop** — Exercise the Overview and compact inspector with the same saved records at phone, tablet and desktop widths. Verify keyboard, file handoff and accessibility on real devices.
- **Future features** — Profile rename and deletion are absent from the current profile picker. Add their tests with those controls. Use a previous signed release for upgrade testing in addition to the synthetic legacy Pay, EPF and Work migration and interrupted worker update.
- **Release checks** — Exercise abrupt termination, journal recovery, large datasets, real storage pressure, old backup fixtures, screen readers and assistive technology. Browser snapshots do not replace this review.

## Coverage register

Use one stable case ID per journey. Give branches suffixes such as `B01-cancel`. Link each case to a spec and its most recent CI result or a dated device record. Begin with the [manual checklist](WALLET_UPDATES_TEST_CHECKLIST.md), reconcile older Pay, EPF and Work cases with upgraded vaults, then add cases for every new control. At 760 CSS pixels and wider, verify the live Overview and split workspace. Below 760 pixels verify the phone layout and the same saved records. Include installed app mode on a physical tablet in release checks.

| Cases | Spec | Target behaviour |
| --- | --- | --- |
| V01–V03 | `access.spec.ts` | New and returning users, empty starter selection, key confirmation, password visibility, incorrect inputs, recovery, password changes and cancelled setup. |
| V04–V12 | `sessions.spec.ts` | Manual and inactivity lock, background and foreground around timeout, refresh, tab close, process restart, stale tabs after reset or restore. Back and forward cannot reveal locked content or save stale edits. |
| B01–B04 | `backup.spec.ts` | Full restore, older supported backups, wrong credentials, unsupported or incomplete files, interrupted write, cancelled replacement, blocked sharing and download fallback. Validate restored content independently of the success message. |
| P01–P03 | `offline.spec.ts` | Cold restart offline, slow scanner download, interrupted update, previous production build upgraded on the same origin, refresh recovery, one launch handoff and no blank screen. Check edits survive each transition. |
| N01–N06 | `android-bridge.spec.ts` | Simulated Android transport for cold restart, unavailable biometrics, password fallback, lockout, invalidation, calendar failure, encrypted backup retry and native Back priority. |
| P04–P12 | `pwa.spec.ts` | Offline assets, list rotation, evicted scanner resources, service worker refusal, installed mode, expired installation prompt, nested Back, installed restart and popup isolation. |
| S01–S04 | `storage.spec.ts` | Lock with unsaved data, recover in the same tab and retry. Default one-third allowance, 50% ceiling, usage floor, unavailable estimate, large files and retry. Appearance reset and offline refresh preserve data. Erasure needs both confirmations and leaves a clean start. |
| I01–I03 | `profiles.spec.ts` | Create, switch, rename and delete profiles. Use matching card titles with different answers. Verify isolated results in search, recents, attachments, selections and export. Reopen after migration and repeat. |
| C01–C05 | `cards.spec.ts` | All three creation paths from Home and All cards, template and blank related cards, combined parent view, duplicate and View card, edit, delete, cancel and undo. Verify persisted order after dragging and keyboard moves, a visible drag preview and a three-pin limit. |
| F05–F08 | `quick-save.spec.ts` | Check suggestions, corrections, duplicate lines, privacy and reload on related cards. Verify that multiline paste opens review, a single multiline note remains available, and a failed batch scrolls to the first error. Exercise phone, tablet and desktop sizes. |
| F01–F04 | `details.spec.ts` | Value-first editing, metadata changes with an attachment, expiry, hidden empty fields, paired dates, overlap warnings, career gaps, education, custom categories and old templates. Check validation retains input, including when Back is pressed. |
| L01–L08 | `lists.spec.ts` | Multiline paste, blank lines, repeated items, stable positions on tick, new category and icon, move, undo, touch, mouse and keyboard reordering, linked reminders, tablet draft switching, persistence. Verify list cards use the same proportions as other cards. |
| Q01–Q04 | `search-and-copy.spec.ts` | Card and compact modes across Home, Search and All cards, no results, sensitive masking, reveal timeout, favourites, selection, saved sets and forms. Check private review, clipboard denial, success feedback and clearing after lock. |
| D01–D04 | `documents.spec.ts` | Image and PDF preview from attachment count, zoom, large or invalid file, scan review and cancellation, removal and download. Include a real small OCR fixture. Verify selective PDF exports exclude every unselected answer. |
| A01–A03 | `schedule.spec.ts` | Create, edit, reschedule, delete with in-app confirmation, time zones, midnight, reminder, calendar and Maps handoff, cancelled handoff and unavailable app. Assert the outgoing draft without sending it. |
| H01–H03 | `settings-and-help.spec.ts` | Saved appearance and comfort, storage and security navigation, install states, help and legal pages before unlock and in Settings, offline reading and Back. Inspect contact links for accidental private content. Never send email. |
| W01–W05 | `desktop.spec.ts` | Open real mobile-created data at desktop width in the same profile. Edit, search, attach, lock and confirm again at phone width. Check keyboard, focus, split panes, resized windows, installed mode and empty states. |
| U01–U06 | `visual.spec.ts` | Quick save, per-line paste review, light and dark, large text, long names, landscape, dialogs, reduced motion, keyboard navigation, focus return, screen reader names, hidden content and horizontal overflow. Review screenshot changes for clipping, spacing and inconsistent card sizes. |

For each spec include a success, a failure or cancellation, and reopening after a persisted change where applicable. Exercise empty, single-item and large collections. Cover validation combinations in fast Node tests and keep representative examples in the browser. Track browser and native results separately.

## Runner design

- The [runner configuration](../playwright.config.ts) pins project selection and disables retries. Shared fixtures fail on uncaught errors and unexpected native browser dialogs. Store reusable user actions in `e2e/flows/`. Keep outputs, profiles and downloaded vaults out of Git.
- Use `pnpm build` followed by `pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort` through the runner's web server configuration. Use a dedicated test origin and fail on a port collision. Avoid the developer's installed PWA origin. Give restart and upgrade tests an isolated server, port and temporary persistent profile per worker.
- Follow [Playwright's best practices](https://playwright.dev/docs/best-practices). Use roles, labels, visible outcomes and retrying assertions. Reserve test IDs for ambiguous interactions such as a drag handle. Fail on unexpected page errors and native browser dialogs. Avoid sleeps, CSS selectors tied to styling, and shared test ordering.
- Use real IndexedDB, encryption, files and service workers for end-to-end journeys. Use a fixed test clock for expiry and timeout boundaries. Stub only external boundaries such as a denied clipboard, a quota error or a cancelled calendar picker. Keep the offline suite free of request interception.
- Isolate each vault. Use temporary local directories for downloads and browser profiles. Remove them after closing the browser, including on failure. Use synthetic data only. Never attach a real backup, device profile or recovery key to a ticket.
- Disable traces, screenshots and video by default for credential, recovery and backup flows. Avoid secrets in assertion messages, test titles, console logs and reports. Allow visual snapshots only on approved synthetic screens. Review artifacts before upload and set short retention.
- Tag portable user journeys with `@portable` or `@smoke` so Firefox and WebKit run them too. Keep CDP, process restarts and screenshot-specific tests on the appropriate Chromium project.

## Release gates

| When | Coverage | Decision |
| --- | --- | --- |
| Every PR | Lint, types, Node tests, build, Chromium flows, portable Firefox and WebKit journeys, and visual comparisons. | Require green checks. Every bug fix includes a case that reproduces the defect before the fix. |
| Nightly | Chromium, Firefox and WebKit on supported flows. Test 320, 360, 390, 430, 759, 760, 1024 and 1440 px, plus landscape. Rotate theme, text size and layout combinations. Use fixed browser, OS and font versions for screenshot baselines. | Review visual diffs and first-attempt failures. Never accept new baselines automatically. Assign an owner and deadline for flaky tests. |
| Release candidate | Full suite on the release SHA, previous-version migration, production-size synthetic dataset, real installed PWA, Android APK and manual accessibility checks. Record device, OS, browser, build and observed result. | Block on any data loss, access failure, privacy leak, broken restore, failed critical case or unverified critical platform. A retry alone cannot clear a critical failure. |

Run the [Android device checks](ANDROID_DEVELOPMENT.md) for fingerprint or strong face unlock, invalidation and password fallback, system Back, calendar, chooser and file picker. Use the [PWA guide](LOCAL_PWA_USB_DEVELOPMENT.md) for real install, app switch, launcher, offline launch and updates. Check passkey support and the unsupported-device path separately. Browser emulation cannot verify the hardware prompt, native storage or launcher.

For each release report the count of **passed, failed, flaky, manual pending and unimplemented** cases per supported platform, with the commit SHA and links to evidence. The denominator includes unimplemented cases. Record unsupported combinations separately with a reason. Revisit the register whenever a screen, storage format, permission or recovery path changes.
