# Pocket Vault regression strategy

**Status: proposed.** The repository runs Node tests with `pnpm test`. Browser checks so far have been exploratory. This plan defines the Playwright suite to add, how to measure coverage, and which checks still need physical devices. No Playwright command or gate below is active yet.

The most serious failures are losing access, losing saved work, exposing a private answer, and reporting a successful backup that cannot be restored. Test these before polishing screenshots. Passing tests reduce risk. They cannot guarantee a defect-free vault.

## First milestone

Build one production bundle and run these five independent journeys against it on every pull request. Begin with mobile Chromium where the complete wallet exists. Add the same journeys to desktop as each feature is connected to real vault data.

1. **V01** Create a disposable vault, confirm the recovery key, choose ID and Career, save a unique answer, lock, reject a wrong password and unlock with the right one. Reopen and check the exact saved answer.
2. **V02** Recover a populated vault with its recovery key. Cancel once and try an invalid key before succeeding. Confirm the new password works, the old one fails and the existing details and attachment still open. Check that device unlock needs re-enrollment.
3. **B01** Export two profiles with a related card, list, private detail and attachment. Restore into a second, isolated browser profile. Compare the relationships, list positions and attachment bytes. Try an invalid file and cancel replacement in a populated destination. Reopen it and confirm its original content survived.
4. **P01** Wait for offline readiness, close the browser, stop the server, reopen the same temporary profile and unlock offline. Edit a card, restart again and read it back. Verify the lock screen appears before any private content.
5. **S01** Fill the configured storage allowance, attempt a save and verify the draft survives the error. Free space, retry, reopen and find exactly one new record. Simulate a browser quota failure separately from the app allowance.

Start with the real setup flow. Once V01 is stable, use shared UI helpers for the other four. Keep each case able to run alone and in any order. Never introduce a production unlock bypass to make tests faster.

## Coverage register

Use one stable case ID per journey. Give branches suffixes such as `B01-cancel`. Link each case to a spec and its most recent CI result or a dated device record. Begin with the [manual checklist](WALLET_UPDATES_TEST_CHECKLIST.md), reconcile older Pay, EPF and Work cases with upgraded vaults, then add cases for every new control. Keep missing desktop features marked **pending**. A page of example data cannot pass a persistence test.

| Cases | Proposed spec | What must be demonstrated |
| --- | --- | --- |
| V01–V03 | `access.spec.ts` | New and returning users, empty starter selection, key confirmation, password visibility, incorrect inputs, recovery, password changes and cancelled setup. |
| V04–V06 | `sessions.spec.ts` | Manual and inactivity lock, background and foreground around timeout, refresh, tab close, process restart, stale tabs after reset or restore. Back and forward cannot reveal locked content or save stale edits. |
| B01–B04 | `backup.spec.ts` | Full restore, older supported backups, wrong credentials, unsupported or incomplete files, interrupted write, cancelled replacement, blocked sharing and download fallback. Validate restored content independently of the success message. |
| P01–P03 | `offline.spec.ts` | Cold restart offline, slow scanner download, interrupted update, previous production build upgraded on the same origin, refresh recovery, one launch handoff and no blank screen. Check edits survive each transition. |
| S01–S03 | `storage.spec.ts` | Default one-third allowance, 50% ceiling, usage floor, unavailable estimate, large files and retry. Appearance reset and offline refresh preserve data. Erasure needs both confirmations and leaves a clean start. |
| I01–I03 | `profiles.spec.ts` | Create, switch, rename and delete profiles. Use matching card titles with different answers. Verify isolated results in search, recents, attachments, selections and export. Reopen after migration and repeat. |
| C01–C05 | `cards.spec.ts` | All three creation paths from Home and All cards, template and blank related cards, combined parent view, duplicate and View card, edit, delete, cancel and undo. Verify persisted order after dragging and keyboard moves, a visible drag preview and a three-pin limit. |
| F01–F04 | `details.spec.ts` | Value-first editing, metadata changes, expiry, hidden empty fields, paired dates, overlap warnings, career gaps, education, custom categories and old templates. Check validation retains input, including when Back is pressed. |
| L01–L03 | `lists.spec.ts` | Multiline paste, blank lines, repeated items, stable positions on tick, new category and icon, move, undo, persistence. Verify list cards use the same proportions as other cards. |
| Q01–Q04 | `search-and-copy.spec.ts` | Card and compact modes across Home, Search and All cards, no results, sensitive masking, reveal timeout, favourites, selection, saved sets and forms. Check private review, clipboard denial, success feedback and clearing after lock. |
| D01–D04 | `documents.spec.ts` | Image and PDF preview from attachment count, zoom, large or invalid file, scan review and cancellation, removal and download. Include a real small OCR fixture. Verify selective PDF exports exclude every unselected answer. |
| A01–A03 | `schedule.spec.ts` | Create, edit, reschedule, delete with in-app confirmation, time zones, midnight, reminder, calendar and Maps handoff, cancelled handoff and unavailable app. Assert the outgoing draft without sending it. |
| H01–H03 | `settings-and-help.spec.ts` | Saved appearance and comfort, storage and security navigation, install states, help and legal pages before unlock and in Settings, offline reading and Back. Inspect contact links for accidental private content. Never send email. |
| W01–W03 | `desktop.spec.ts` | Open real mobile-created data at desktop width in the same profile. Edit, search, attach, lock and confirm again at phone width. Check keyboard, focus, split panes, resized windows, installed mode and empty states. |
| U01–U03 | `layout.spec.ts` | Light and dark, large text, long names, landscape, dialogs, reduced motion, keyboard navigation, focus return, screen reader names, hidden content and horizontal overflow. Review screenshot changes for clipping, spacing and inconsistent card sizes. |

For each spec include a success, a failure or cancellation, and reopening after a persisted change where applicable. Exercise empty, single-item and large collections. Cover validation combinations in fast Node tests and keep representative examples in the browser. Track browser and native results separately.

## Runner design

- Add `@playwright/test` as a pinned development dependency. Keep `playwright.config.ts` at the root. Group the specs above under `e2e/`, with shared `fixtures/`, small `flows/` helpers and synthetic `data/`. Keep runner outputs, browser profiles and downloaded vaults out of Git.
- Use `pnpm build` followed by `pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort` through the runner's web server configuration. Use a dedicated test origin and fail on a port collision. Avoid the developer's installed PWA origin. Give restart and upgrade tests an isolated server, port and temporary persistent profile per worker.
- Follow [Playwright's best practices](https://playwright.dev/docs/best-practices). Use roles, labels, visible outcomes and retrying assertions. Reserve test IDs for ambiguous interactions such as a drag handle. Fail on unexpected page errors and native browser dialogs. Avoid sleeps, CSS selectors tied to styling, and shared test ordering.
- Use real IndexedDB, encryption, files and service workers for end-to-end journeys. Use a fixed test clock for expiry and timeout boundaries. Stub only external boundaries such as a denied clipboard, a quota error or a cancelled calendar picker. Keep the offline suite free of request interception.
- Isolate each vault. Use temporary local directories for downloads and browser profiles. Remove them after closing the browser, including on failure. Use synthetic data only. Never attach a real backup, device profile or recovery key to a ticket.
- Disable traces, screenshots and video by default for credential, recovery and backup flows. Avoid secrets in assertion messages, test titles, console logs and reports. Allow visual snapshots only on approved synthetic screens. Review artifacts before upload and set short retention.
- Proposed commands after setup are `pnpm exec playwright test --grep @critical` for the release blockers, `pnpm exec playwright test` for the full matrix and `pnpm exec playwright test --ui` for local debugging.

## Release gates

| When | Coverage | Decision |
| --- | --- | --- |
| Every PR | Existing lint, types, Node tests and build. Add V01, V02, B01, P01 and S01, then the changed area's cases. Include a desktop smoke check and mobile Chromium at 390 × 844. | Require green checks. Every bug fix includes a case that reproduces the defect before the fix. |
| Nightly | Chromium, Firefox and WebKit on supported flows. Test 320, 360, 390, 430, 759, 760, 1024 and 1440 px, plus landscape. Rotate theme, text size and layout combinations. Use fixed browser, OS and font versions for screenshot baselines. | Review visual diffs and first-attempt failures. Never accept new baselines automatically. Assign an owner and deadline for flaky tests. |
| Release candidate | Full suite on the release SHA, previous-version migration, production-size synthetic dataset, real installed PWA, Android APK and manual accessibility checks. Record device, OS, browser, build and observed result. | Block on any data loss, access failure, privacy leak, broken restore, failed critical case or unverified critical platform. A retry alone cannot clear a critical failure. |

Run the [Android device checks](ANDROID_DEVELOPMENT.md) for fingerprint or strong face unlock, invalidation and password fallback, system Back, calendar, chooser and file picker. Use the [PWA guide](LOCAL_PWA_USB_DEVELOPMENT.md) for real install, app switch, launcher, offline launch and updates. Check passkey support and the unsupported-device path separately. Browser emulation cannot verify the hardware prompt, native storage or launcher.

For each release report the count of **passed, failed, flaky, manual pending and unimplemented** cases per supported platform, with the commit SHA and links to evidence. The denominator includes unimplemented cases. Record unsupported combinations separately with a reason. Revisit the register whenever a screen, storage format, permission or recovery path changes.
