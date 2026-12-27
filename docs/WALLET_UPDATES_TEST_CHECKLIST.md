# Wallet updates — manual test checklist

Use this checklist to verify the ID, Pay, EPF, Work, and vault-recovery changes in PR #30.

**Test with synthetic data only.** Do not enter real identity numbers, UANs, salary details, or recovery keys while testing.

The [regression strategy](E2E_TEST_STRATEGY.md) links to the automated Playwright specs, explains how to run them and identifies checks that still require a physical device.

## Quick save and Paste several on a phone

- [ ] On a blank related card, tap **Add your first detail**. Enter a phone number, correct the suggestion to Note, then open More options and go back. Check that the keyboard leaves Save reachable and the draft survives.
- [ ] Paste multiple lines from another app using the keyboard paste action. Check that empty lines are ignored, duplicates stay separate and switching to Quick save keeps the whole note.
- [ ] Change a suggestion to Email for an invalid line near the top. Save and check that the line comes into view. Correct it, hide the batch, save, lock and reopen. Check that existing details remain and each new entry can be revealed individually.
- [ ] Rotate the device, test a long address in dark mode and verify that the format picker and save button stay within reach.

## Current release scope — remaining work (excluding Android build)

This is the working backlog for the Web release. A checkbox means the work or validation is still pending; do not mark it complete based on code presence alone.

### Feature work still outstanding

- [ ] **Desktop web parity** — Open a real profile at 760 px and wider. Check Overview, the compact split inspector, masked answers, file previews, and lock. Rotate a tablet, then confirm the same edits in the phone layout.
- [ ] Drag a checked list item and reorder by keyboard. Reload, then confirm its position and category.
- [ ] Set a reminder on one of two identical items, edit its time, open the linked item from Schedule and verify calendar handoff. Test item removal and Undo.
- [ ] **Desktop information** — Create, view, edit, delete and restore a card. Verify persistence on reopen.
- [ ] **Custom categories:** implement category creation and management; the current sidebar action is a placeholder.
- [ ] **Encrypted document attachments:** add attachment upload, encryption before persistence, viewing/download, and inclusion in encrypted backups.
- [ ] **Profile preview and PDF export:** generate a printable one-page profile from selected vault fields.
- [ ] **Storage and large-file handling:** replace placeholder storage usage with real measurements and handle IndexedDB quota limits, large backup files, and interrupted operations safely.
- [ ] **Cross-browser/offline readiness:** verify production service-worker caching, offline startup/navigation, and browser storage persistence/eviction behaviour.
- [ ] **Help and settings** — Confirm that Help & support opens the public FAQs independently and the Recovery shortcut opens Security settings.
- [ ] Verify Terms, Privacy and Help & contact before unlocking, then Settings → Help & legal. Check offline access, larger text, both themes and device Back.
- [ ] Complete the [contact and legal review](HELP_AND_LEGAL.md). Confirm the release mailbox, verify that email drafts contain no vault data, and check the public policy without signing in.

### Web release testing still outstanding

- [ ] Run the full core vault, card, subcard, custom-field, saved-form, and profile journeys on the latest main build.
- [ ] Test browser app switching on Chrome Android: return before the configured inactivity timeout and confirm the vault stays unlocked; return after the timeout and confirm it locks.
- [ ] Test desktop Chrome/Edge app-tab switching and inactivity lock behaviour.
- [ ] Test manual lock, refresh, tab close/reopen, and browser process restart; a new process must require unlock because the encryption key is memory-only.
- [ ] Exercise encrypted backup export/import with valid, invalid, malformed, unsupported-version, and tampered files; verify the active vault is unchanged after a failed/cancelled restore.
- [ ] Verify backup and restore preserve every supported record type and relationship. Add attachment cases when attachment support is implemented.
- [ ] Complete the security review, including encryption/key lifecycle, migration, XSS exposure while unlocked, dependency audit, and sensitive-data logging.
- [ ] Complete responsive, keyboard, screen-reader, empty/error-state, and visual checks.
- [ ] Profile production load, bundle size, repeated navigation, heap growth, IndexedDB performance, and backup/restore performance.
- [ ] Review the [browser coverage register](E2E_TEST_STRATEGY.md) against this release. Run remaining device checks and record outcomes separately.
- [ ] Run the final lint, typecheck, test suite, and production build; record the exact commit and results below.

For native Keystore unlock and phone calendar checks, see [Android development](ANDROID_DEVELOPMENT.md). For the browser version, see [PWA installation and refresh](LOCAL_PWA_USB_DEVELOPMENT.md).

## Quick lists and mobile shortcuts

Use a disposable profile on a phone. Repeat in both themes and with compact layout enabled.

- [ ] From Home and All cards, check that **Add card** offers **Quick list**, **Use a template** and **Custom card**. Verify scanning still opens separately.
- [ ] Open Quick list. Type one item with the soft keyboard and press Enter. Paste three lines, including a blank line. Check that only non-empty items appear and the keyboard remains ready.
- [ ] Tick the middle item. Its position and the scroll offset should stay fixed. Edit its text and add a note. Remove it and use Undo.
- [ ] Create a category with an icon and assign two items. Toggle grouping, tick one, unassign the other and return to original order. Switch lists with unfinished text and check it is still there on return.
- [ ] Search for a note, open its list, then go back. Confirm the same search text, filter, order and scroll position. Repeat from an expanded group in All details.
- [ ] Lock and reopen offline. Check list names, notes, icons, checked states and grouping. Export a selected item as PDF. Restore an encrypted backup into a disposable vault and compare.
- [ ] Use **Fill in details**, skip an answer and finish later. Return to the remaining blanks. From the three-dot menu, hide empty details on one card and confirm other cards are unchanged.
- [ ] Compare a new Career card, an older record with Exit date, a related employer and an education card. Check that each date pair stays together in the card, combined overview and All details. Check the inline editor and larger text at 320 px.
- [ ] Select one answer and several answers. Check the clipboard contents and temporary checkmarks. Deny clipboard access and verify the selection stays available without a success indicator. Review private or cross-card selections before copying.
- [ ] Verify that **Quick list** and **My lists** use matching card dimensions. Switch to compact mode and check both views again.
- [ ] Turn on tap to edit in Personalization. Verify long press and **Select for copying** both start selection. Turn it off and verify tap selects again.
- [ ] Move an editable detail with a file and a star. Check its saved set and favourite. Preview the file, remove it from the card and undo. Confirm recent file history clears on lock and profile change.
- [ ] Rename one related card, recycle it and restore it from Settings → Data. Check that it returns to the right parent and retains files.
- [ ] Undo card reordering and unpinning a set. Save an upcoming appointment and check **Later** and **Add to calendar** separately. Confirm the phone calendar only receives a draft after an explicit choice.

## Related cards and confirmations

- [ ] Add a company and a file to Career, then tap **+ Related → Copy template**. Verify the new card has the same fields and no saved answers, expiry dates, stars or attachments.
- [ ] Add another related card using **Start from scratch**. Confirm it is empty.
- [ ] Enter a different company in the related card and open **View card and related details**. Confirm the headings separate the companies, private details stay masked and unrelated cards are excluded. Lock, reopen and verify again.
- [ ] Star one detail. Tap your name on Home, then **Favourites**. Check that it shows the starred detail and leaves Home pinning unchanged.
- [ ] On Schedule, cancel deletion with the Cancel button and device Back. Confirm the appointment is still present. Delete it and verify the event disappears. Use the same checks for files, categories and saved sets.

---

## Test setup

- [ ] Use the latest PR #30 branch/build.
- [ ] Test in a fresh vault and in a vault containing existing sample data.
- [ ] Test on a desktop browser and a mobile-sized viewport.
- [ ] Record browser/device, build or commit, result, and any issue for each failed item.
- [ ] After each data change, lock and unlock the vault to verify encrypted persistence.

## 1. Vault recovery navigation

- [ ] From the locked-vault screen, choose **Recover your vault**.
- [ ] Confirm a visible **Back** action is available.
- [ ] Select Back and confirm the unlock screen is shown.
- [ ] Confirm returning to unlock does not clear or alter the recovery input unexpectedly.
- [ ] Re-enter recovery and complete a successful recovery with a test recovery key.
- [ ] Try an invalid recovery key; confirm access is denied and the user can return to unlock.
- [ ] Confirm recovery does not silently replace existing vault data.

## 2. ID card

- [ ] Confirm the ID card is present and has no **Delete card** action.
- [ ] Confirm these fields are available: Full name, Email, Mobile, PAN, Aadhaar, Driving license number, Voter card ID number, and Address.
- [ ] Confirm Full name, Email, and Mobile do not have a field-delete action.
- [ ] Confirm optional ID fields can still be edited and saved.
- [ ] Confirm sensitive values remain masked until explicitly revealed.
- [ ] Confirm copy/reveal actions still work where provided.
- [ ] Lock and unlock; confirm edited values persist.

## 3. Pay card

- [ ] Confirm the Pay card has no **Delete card** action.
- [ ] Confirm the fields are Total CTC, Fixed, and Variable.
- [ ] Confirm Previous CTC and IFSC are no longer displayed.
- [ ] Confirm Total CTC, Fixed, and Variable have no field-delete action.
- [ ] Edit each value and confirm the displayed value updates.
- [ ] Confirm salary values are masked if marked sensitive.
- [ ] Lock and unlock; confirm edited values persist.

## 4. EPF card

- [ ] Confirm the card label is **EPF**, not PF.
- [ ] Confirm the EPF card has no **Delete card** action.
- [ ] Confirm UAN has no field-delete action.
- [ ] Edit UAN using synthetic data and confirm it persists after lock/unlock.
- [ ] Confirm masking and reveal/copy behaviour remain correct if supported.

## 5. Work card — current employment

- [ ] Confirm the Work card has no **Delete card** action.
- [ ] Confirm these fields are available: Company, Current employer (Yes/No), Joining date, Exit date, Work location, Address, UAN available (Yes/No), Member ID, Designation on Exit, and Last drawn salary.
- [ ] Confirm none of the listed Work fields has a field-delete action.
- [ ] Set Current employer to Yes and confirm the current-employer value is saved.
- [ ] Set Current employer to No and confirm the value is saved.
- [ ] Set UAN available to No; confirm Member ID is hidden.
- [ ] Set UAN available to Yes; confirm Member ID appears and can be edited.
- [ ] Enter a synthetic Member ID and confirm it persists after lock/unlock.
- [ ] Confirm dates and salary render correctly and long company/address values do not break the layout.

## 6. Earlier employment

- [ ] Open the Work card's earlier-employment/history view.
- [ ] Confirm an **Add employment details** action is available.
- [ ] Add an earlier employer with company and joining date.
- [ ] Add exit date, work location, address, designation on exit, and last drawn salary.
- [ ] Set UAN available to No and confirm Member ID is not requested/shown.
- [ ] Set UAN available to Yes and confirm Member ID can be entered.
- [ ] Save and confirm the new employment appears as a separate card.
- [ ] Add a second employment with an earlier/later date and confirm cards sort newest-first by date.
- [ ] Confirm earlier-employment cards do not expose delete actions for the listed fields.
- [ ] Navigate away and back; confirm the entries remain.
- [ ] Lock and unlock; confirm all employment entries persist.

## 7. Responsive layout and accessibility

- [ ] Check ID, Pay, EPF, Work, recovery, and employment-history screens at narrow mobile width.
- [ ] Confirm no horizontal page overflow or clipped controls.
- [ ] Confirm all actions can be reached by keyboard and have visible focus.
- [ ] Confirm buttons and form labels are understandable and inputs remain usable at mobile size.
- [ ] Confirm empty values, long values, and validation messages do not overlap other content.

## 8. Regression checks

- [ ] Dashboard navigation and wallet selection still work.
- [ ] Existing field editing, reveal, and copy actions still work.
- [ ] Saved form templates still open, edit, and save correctly.
- [ ] Encrypted backup export still completes.
- [ ] Restore from a valid backup still works after explicit confirmation.
- [ ] Invalid backup/recovery credentials fail safely without replacing vault contents.
- [ ] Manual lock and automatic lock still clear decrypted UI state.
- [ ] No unexpected browser console errors appear during the flows above.

## Test record

| Environment | Build / commit | Tester | Date | Result / issue |
|---|---|---|---|---|
| Desktop browser |  |  |  |  |
| Mobile browser / PWA |  |  |  |  |
| Android (if available) |  |  |  |  |

**Release gate:** Do not mark this work fully tested until all applicable checks pass. For any failure, record the exact steps, expected result, actual result, and a screenshot or console error with personal data removed.

---

# Pocket Vault Web App — regression and release-readiness checklist

Use this section as the broader Web App beta baseline. Run it against the latest main/PR build and record evidence; a passing CI workflow alone does not satisfy these checks.

**Safety:** Use synthetic data only. Never paste real identity details, passwords, recovery keys, salary information, or decrypted vault contents into screenshots, logs, or issue reports.

## A. Core functionality

### A1. Vault setup and access (P0)
- [ ] First-time vault creation succeeds with a valid master password.
- [ ] Password validation rejects weak/short input according to the current policy.
- [ ] Recovery key is generated and presented clearly during setup.
- [ ] Recovery key confirmation rejects an incorrect confirmation.
- [ ] Existing vault unlocks with the correct password.
- [ ] Incorrect password displays a safe, non-revealing error.
- [ ] Recovery key unlocks the vault and allows password replacement.
- [ ] Refresh while locked does not reveal decrypted data.
- [ ] Closing/reopening the tab starts in the expected locked state.

### A2. Dashboard and navigation (P1)
- [ ] Dashboard loads without uncaught errors.
- [ ] Navigation between every available section works.
- [ ] Desktop, tablet and mobile layouts render correctly.
- [ ] Browser Back/Forward behaviour is predictable and does not expose stale screens.
- [ ] Empty, loading and error states are understandable.
- [ ] Every visible button/action performs its stated function; no placeholder actions remain.

### A3. Wallet and information management (P1)
- [ ] Create a wallet/card and verify it appears in the list.
- [ ] Open and view wallet details.
- [ ] Edit an existing wallet/card and verify changes.
- [ ] Delete a deletable wallet only after explicit confirmation.
- [ ] Add, edit and delete individual deletable fields.
- [ ] Protected/mandatory fields follow the intended deletion restrictions.
- [ ] Long values and multiline content remain readable and do not break layout.
- [ ] Changes survive refresh, lock and unlock.

### A4. Saved forms (P1)
- [ ] Create a form template.
- [ ] Add custom questions and answers.
- [ ] Select existing vault fields for a template.
- [ ] Edit a saved template without creating a duplicate.
- [ ] Delete a template only after confirmation.
- [ ] Form data persists after refresh and lock/unlock.

### A5. Backup and restore (P0)
- [ ] Choose **Create backup** and save the encrypted file. Verify **Restore from backup** can open it.
- [ ] Cancel or block sharing. Check that the existing backup is still available to save without creating another file. Verify the backup reminder date does not advance on cancellation.
- [ ] Inspect a test backup and verify sensitive record values are not plaintext.
- [ ] Verify backup contains no plaintext DEK, password, recovery key or other secret key material.
- [ ] Restore using the backup's master password.
- [ ] Restore using the backup's recovery key.
- [ ] Invalid, malformed, unsupported-version and tampered backups are rejected.
- [ ] Cancel the replacement confirmation and verify the existing vault remains unchanged.
- [ ] Confirm replacement requires an explicit user action.
- [ ] Restored records, IDs, relationships and values are intact.
- [ ] A failed restore leaves the existing vault usable and unchanged.

### A6. Locking and sessions (P0)
- [ ] Manual lock works from the profile/settings area.
- [ ] Five-minute inactivity lock works.
- [ ] Hiding/backgrounding the document triggers the documented lock behaviour.
- [ ] Decrypted UI state is cleared when the vault locks.
- [ ] Pending encrypted persistence completes before lock is finalized.
- [ ] Persistence failure is surfaced and does not silently discard unsaved changes.
- [ ] Activity listeners and timers are cleaned up after lock/unmount.

### A7. Persistence and migration (P0)
- [ ] IndexedDB unavailable/blocked errors are handled without a blank or misleading success state.
- [ ] Legacy plaintext migration imports valid existing data correctly.
- [ ] Legacy plaintext data is cleared only after encrypted data and vault descriptor are safely persisted.
- [ ] Invalid legacy records are handled safely and do not corrupt valid records.
- [ ] Repeated refreshes do not duplicate or lose records.
- [ ] Interrupted writes/transaction aborts do not leave a partially replaced vault.
- [ ] Multiple tabs or blocked database upgrades produce a safe, understandable outcome.

### A8. Accessibility and usability (P1)
- [ ] Keyboard navigation reaches every interactive control in a logical order.
- [ ] Focus indicators are visible.
- [ ] Dialogs support keyboard interaction and sensible focus handling.
- [ ] Inputs have programmatic labels and useful validation messages.
- [ ] Status and error messages are announced meaningfully to assistive technology.
- [ ] Responsive layouts have no unintended horizontal overflow.

## B. Security review (P0)

- [ ] AES-GCM encryption is applied before sensitive records are written to IndexedDB.
- [ ] Argon2id parameters, salt generation and password bounds match the documented configuration.
- [ ] DEK is never persisted in plaintext.
- [ ] Password and recovery wrappers independently protect the same DEK.
- [ ] AES-GCM nonces are freshly generated and not reused with the same key.
- [ ] Vault ID and record ID are authenticated as additional authenticated data (AAD).
- [ ] Backup contains encrypted records and key wrappers only, with no plaintext sensitive records or raw key material.
- [ ] Decryption/authentication failures fail closed and do not return partial plaintext.
- [ ] No passwords, recovery keys, DEKs or decrypted records appear in console logs or error telemetry.
- [ ] No unsafe HTML injection or execution of untrusted scripts is present.
- [ ] Review dependencies and lockfile for unexpected or vulnerable packages.
- [ ] Review lock lifecycle and minimize the lifetime/references of decrypted data and keys.
- [ ] Document browser-side threat limitations: XSS or malicious JavaScript running while unlocked can access decrypted data.

## C. Browser and device compatibility (P1)

- [ ] Chrome desktop on Windows.
- [ ] Edge desktop on Windows.
- [ ] Chrome on Android.
- [ ] Installed Android PWA.
- [ ] Safari on iPhone, if included in the supported browser matrix.
- [ ] Small-screen viewport and device rotation.
- [ ] Refresh, tab close/reopen and browser session restoration.
- [ ] Offline startup and navigation after the app has been installed/cached.
- [ ] IndexedDB persistence and browser storage eviction/clearing behaviour are documented and tested.

## D. Performance and memory (P2)

- [ ] Measure initial load and production JavaScript bundle size.
- [ ] Profile navigation and major interactions with browser Performance tools.
- [ ] Check React re-render frequency for wallet lists, detail views and forms.
- [ ] Inspect heap snapshots during repeated navigation for retained objects/leaks.
- [ ] Check event listeners, timers and visibility handlers for leaks.
- [ ] Measure IndexedDB reads/writes with a realistically sized synthetic vault.
- [ ] Test encrypted backup export and restore near the supported file-size limit.
- [ ] Check for long tasks, frozen UI, excessive memory growth and console warnings.

## E. Code quality and engineering (P1)

- [ ] ESLint completes without errors.
- [ ] TypeScript typecheck completes without errors.
- [ ] Unit tests cover critical crypto, lifecycle, persistence and backup logic.
- [ ] React component/integration tests cover critical user journeys.
- [ ] Browser E2E tests cover setup, unlock, CRUD, forms, backup, restore and locking.
- [ ] No stale/unused components or unreachable code remain in touched areas.
- [ ] No duplicated business logic or unnecessary dependencies are introduced.
- [ ] Error handling is consistent and does not expose sensitive values.
- [ ] No secrets or real personal data are committed to Git.
- [ ] CI validates install, lint, tests, typecheck and production build.

## F. Visual and interaction review (P2)

- [ ] Review Dashboard, vault setup, unlock, wallet list, wallet detail, add/edit wallet, form builder, profile, backup/restore and lock screens.
- [ ] Review each major screen at desktop and mobile widths.
- [ ] Check spacing, typography, hierarchy and consistency with design tokens.
- [ ] Check empty/loading/error states, dialogs, button states and validation feedback.
- [ ] Confirm no clipped content, overlapping controls or accidental horizontal scroll.
- [ ] Confirm destructive actions are clearly distinguished and require confirmation.

## G. Release readiness and defect triage

| Priority | Definition | Release treatment |
|---|---|---|
| P0 | Data loss, security vulnerability, vault unrecoverable, or app unusable | Must fix before beta |
| P1 | Important user journey or core functionality broken | Must fix before beta unless explicitly accepted and documented |
| P2 | Accessibility, usability, compatibility or performance issue | Fix or document an explicit beta limitation |
| P3 | Cosmetic improvement or enhancement | May be deferred with an issue |

**Web beta gate:** No unresolved P0 issues. All P1 journeys must pass or have an explicitly approved, documented exception. Record browser/device, commit, steps, expected result, actual result and sanitized evidence for every failure. Do not mark an item complete without executing it.

## H. Regression execution record

| Area | Environment | Commit/build | Tester | Date | Pass/fail | Issue/evidence |
|---|---|---|---|---|---|---|
| Core functionality |  |  |  |  |  |  |
| Security |  |  |  |  |  |  |
| Compatibility |  |  |  |  |  |  |
| Performance |  |  |  |  |  |  |
| Accessibility / visual |  |  |  |  |  |  |

---

# PR #30 — wallet-specific manual checks

Continue with the wallet-specific checklist below when validating the ID, Pay, EPF, Work and employment-history changes in PR #30.
