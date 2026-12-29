# Pocket Vault Playwright cases

This list tracks the test titles and projects selected by `pnpm exec playwright test --list`. It describes coverage, not pass results. See the [setup and CI guide](E2E_TEST_STRATEGY.md) for browser installation, manual checks and screenshot review.

See the [Phase 1 mobile checklist](PHASE_1_MOBILE.md) for native tests and the checks that require a real phone. The Android bridge spec simulates device responses in Chromium. Android CI also installs two APKs and runs the real plugin and WebView tests on an emulator.

## Commands

Run from the repository root with dependencies and Playwright browsers installed. Use the production build and leave port 4173 free.

```powershell
pnpm build
pnpm exec playwright test --list
pnpm exec playwright test --project=chromium android-bridge pwa offline sessions storage backup
pnpm exec playwright test --project=chromium clipboard search-and-copy --grep "Q0"
pnpm exec vitest run sensitiveClipboard vaultResume
pnpm exec playwright test --project=chromium desktop lists schedule quick-save details
pnpm exec playwright test --project=firefox --project=webkit desktop lists quick-save details
pnpm exec playwright test --project=chromium --grep "L04|L06|C05-touch" --repeat-each=3
pnpm exec playwright test --project=visual --grep "U03|U04|U05|U06|U07|U08"
pnpm exec playwright test
```

The last command runs the complete Windows matrix of 116 Chromium, 8 visual, 23 Firefox and 23 WebKit runs. Use `--grep "L04"` to select a case by ID. Keep the list aligned with discovery when adding or renaming cases. The visual project compares screenshots of synthetic records only.

The touch cases use Chromium touch input on the drag handle. They require a visible preview and movement of the other rows before release. L04 covers mouse and keyboard. Check physical Android scrolling and drag behavior separately.

## [access.spec.ts](../e2e/access.spec.ts)

| Playwright title | Projects |
| --- | --- |
| V01 @critical @portable create selected cards, lock, reject wrong password and reopen | chromium, firefox, webkit |
| V02 @critical recover with an enrolled passkey and an attachment | chromium |
| V03 @portable password and recovery confirmation, empty wallet | chromium, firefox, webkit |
| V03-prf unsupported device keeps password fallback | chromium |

## [android-bridge.spec.ts](../e2e/android-bridge.spec.ts)

| Playwright title | Projects |
| --- | --- |
| N01 Android cold WebView restart ignores tab credentials and uses the bundled shell | chromium |
| N02 Android device unlock unavailable with not_enrolled | chromium |
| N02 Android device unlock unavailable with unsupported | chromium |
| N02 Android device unlock unavailable with unavailable | chromium |
| N02 Android device unlock unavailable with update_required | chromium |
| N03 @critical biometric rejection, cancellation, lockout and invalidation retain password access | chromium |
| N04 phone calendar failure offers alternatives and retry only sends the visible event | chromium |
| N05 cancelled, failed and chooser handoffs keep the same encrypted backup available for retry | chromium |
| N06 Android Back prioritizes a sheet, then its screen, and only delegates at home | chromium |
| N07 Play installs link to the store and a missing Android bridge falls back to bundled details | chromium |
| N08 Android clears a sensitive copy by token without sending the answer again | chromium |

## [backup.spec.ts](../e2e/backup.spec.ts)

| Playwright title | Projects |
| --- | --- |
| B01 I01 @critical restore two profiles with list, private field, related card and file in a fresh browser context | chromium |
| B02 B03 @critical unsupported, wrong password, cancel and damaged backup leave the active vault intact | chromium |
| B04 share cancellation, denial and same encrypted download fallback | chromium |
| B05 @critical same-vault restore locks the second tab and preserves the importing tab | chromium |
| B06 @critical offline PWA verifies without replacement and restores with a new password | chromium |
| B07 @critical recover on first launch without creating a temporary vault | chromium |

## [browser-policy.spec.ts](../e2e/browser-policy.spec.ts)

| Playwright title | Projects |
| --- | --- |
| H05 @critical vault and public pages deliver the browser policy | chromium |
| H06 @critical cached PWA keeps its policy and requires offline authentication | chromium |
| V13 @critical returning from the back-forward cache locks even with auto-lock off | chromium |

## [cards.spec.ts](../e2e/cards.spec.ts)

| Playwright title | Projects |
| --- | --- |
| C01 @portable custom card, rename, duplicate and open the independent copy | chromium, firefox, webkit |
| C02 F04 create education templates from All cards | chromium |
| C03 create from template or blank, aggregate, favourite and restore a related card | chromium |
| C04 limit three pins, cancel replacement, replace one and persist | chromium |
| C05 drag overlay, reorder and keyboard moves survive reload | chromium |
| C05-touch dragging by touch changes the saved order in All cards | chromium |

## [clipboard.spec.ts](../e2e/clipboard.spec.ts)

| Playwright title | Projects |
| --- | --- |
| Q05 @critical offline PWA clears the current answer on lock | chromium |
| Q06 @critical a recovery copy expires even when answer clearing is off | chromium |
| Q07 clipboard delay defaults to 30 seconds and preserves Off across reload | chromium |
| Q08 denied cleanup warns on the lock screen without exposing the answer | chromium |

## [concurrency.spec.ts](../e2e/concurrency.spec.ts)

| Playwright title | Projects |
| --- | --- |
| S05 @critical a stale tab cannot overwrite another edit and can export its own copy | chromium |
| S06 @critical missed notifications and a lock cannot promote a stale draft | chromium |
| S07 @critical offline PWA can reload a newer revision without writing on unlock | chromium |
| S08 @critical password recovery locks a conflicting tab and preserves its draft | chromium |

## [desktop.spec.ts](../e2e/desktop.spec.ts)

| Playwright title | Projects |
| --- | --- |
| W01 @smoke real saved details, desktop search, masking and phone lock | chromium, firefox, webkit |
| W02 @portable desktop help opens independently with no opener | chromium, firefox, webkit |
| W03 U01 switch shells at the browser breakpoint without losing the session | chromium |
| W03 touch landscape and tablet layouts in browser mode | chromium |
| W04 @portable tablet split view edits persist on phones and lock hides the workspace | chromium, firefox, webkit |
| W05 attachment on desktop is available in Files, Documents and search | chromium |
| W06 @portable secondary pages keep desktop navigation and use the available width | chromium, firefox, webkit |
| W07 plans survive resizing and open the public site without vault context | chromium |
| W08 workspace keeps data tools, set creation and lock in context | chromium |
| W09 workspace buttons follow mobile theme and leather changes | chromium |

## [details.spec.ts](../e2e/details.spec.ts)

| Playwright title | Projects |
| --- | --- |
| F01 @portable adjacent dates, validation, filtering and persistence | chromium, firefox, webkit |
| F02 guided entry, transfer, nested delete cancellation and undo | chromium |
| F03 add a detail, reject invalid email, set renewal and find in expiry list | chromium |
| F04 overlapping jobs, employment gap and explanatory note | chromium |
| F02 change a label, mark it private and verify the saved metadata | chromium |

## [documents.spec.ts](../e2e/documents.spec.ts)

| Playwright title | Projects |
| --- | --- |
| D01 @critical private image preview, zoom, removal, recent files and lock cleanup | chromium |
| D02 invalid attachment rejected, generated PDF renders next to image | chromium |
| D03 real local OCR, mandatory review and correction before save | chromium |
| D04 @portable selective PDF preview excludes unselected answers and private details | chromium, firefox, webkit |

## [layout.spec.ts](../e2e/layout.spec.ts)

| Playwright title | Projects |
| --- | --- |
| U02 keyboard picker, Escape and focus return | chromium |
| U03 long names, large text and narrow settings panels | chromium |
| U01 standard card dimensions across detail, All cards and search | chromium |

## [lists.spec.ts](../e2e/lists.spec.ts)

| Playwright title | Projects |
| --- | --- |
| L01 @portable multiline entry, blank lines, duplicate items and check order | chromium, firefox, webkit |
| L02 categories, notes, undo and list switching | chromium |
| L03 create a long checklist from All cards, edit its last row and reopen | chromium |
| L03 list and standard cards have equal dimensions in search | chromium |
| L04 drag and keyboard moves preserve checks across a reload | chromium |
| L05 @portable item reminder links to the correct duplicate and can be edited or removed | chromium, firefox, webkit |
| L06 touchscreen drag on a narrow phone moves an item without toggling it | chromium |
| L07 @portable grouped moves preserve other category positions | chromium, firefox, webkit |
| L08 tablet lists preserve unfinished text and keep new items separate | chromium |

## [migration.spec.ts](../e2e/migration.spec.ts)

| Playwright title | Projects |
| --- | --- |
| I03 legacy wallet and profile migrate once, clear old preferences and survive a lock | chromium |

## [offline.spec.ts](../e2e/offline.spec.ts)

| Playwright title | Projects |
| --- | --- |
| P01 @critical full browser restart, unlock, edit and restart with the origin stopped | chromium |
| P02 interrupted scanner download does not block the wallet and can resume | chromium |
| P03 failed service worker install preserves the active shell and refresh preserves data | chromium |

## [profiles.spec.ts](../e2e/profiles.spec.ts)

| Playwright title | Projects |
| --- | --- |
| I02 I03 @portable profile names are unique and same-titled cards have isolated values | chromium, firefox, webkit |

## [pwa.spec.ts](../e2e/pwa.spec.ts)

| Playwright title | Projects |
| --- | --- |
| P04 @critical offline launch assets, public pages and install identity stay on the same origin | chromium |
| P05 offline list changes survive rotation, Back and reload without network | chromium |
| P06 a previously cached scanner asset can be evicted and downloaded again | chromium |
| P07 service worker refusal is visible and leaves the vault usable online | chromium |
| P08 @portable installed iOS mode suppresses the second splash and install offer | chromium, firefox, webkit |
| P09 an expired installation prompt fails gracefully and a fresh prompt works | chromium |
| P10 @portable back through nested sheets and editors keeps the same private draft | chromium, firefox, webkit |
| P11 @critical installed Android PWA keeps no tab key and reloads locked offline | chromium |
| P12 a same-origin popup cannot reuse the opener’s cloned session | chromium |

## [quick-save.spec.ts](../e2e/quick-save.spec.ts)

| Playwright title | Projects |
| --- | --- |
| F05 @portable quick save suggests a phone, accepts a correction and preserves privacy across reload | chromium, firefox, webkit |
| F06 @portable paste several reviews each line and saves the whole batch only after correction | chromium, firefox, webkit |
| F07 desktop quick save preserves multiline text, search and other saved details | chromium |
| F08 tablet scrolls to the first error and saves a private batch in dark mode | chromium |

## [schedule.spec.ts](../e2e/schedule.spec.ts)

| Playwright title | Projects |
| --- | --- |
| A01 @portable create, reschedule across midnight, dismiss and confirm delete | chromium, firefox, webkit |
| A02 A03 linked event, overlap, Maps validation, calendar drafts and alarm file | chromium |
| A03 standalone reminder keeps the chosen alert and omits appointment duration | chromium |

## [search-and-copy.spec.ts](../e2e/search-and-copy.spec.ts)

| Playwright title | Projects |
| --- | --- |
| Q01 @portable search, no results and return to the previous query | chromium, firefox, webkit |
| Q02 selection, copy indicator and denied clipboard access | chromium |
| Q03 private values require confirmation, are masked again and selection clears on lock | chromium |
| Q04 create and rename an answer set, reuse, cancel deletion and delete | chromium |
| Q01 all details filters across cards, masks secrets and restores the query on Back | chromium |

## [sessions.spec.ts](../e2e/sessions.spec.ts)

| Playwright title | Projects |
| --- | --- |
| V04 @critical refresh, Back and new tabs require authentication | chromium |
| V05 auto-lock counts time in the background, returning alone does not extend it | chromium |
| V06 immediate background lock requires fresh authentication | chromium |
| V07 @portable a new vault defaults to five minutes without a saved preference | chromium, firefox, webkit |
| V08 explicitly disabling auto-lock survives refresh and backgrounding | chromium |
| V09 @critical discarded background tab needs authentication after timeout | chromium |
| V10 refresh removes legacy credentials and never resumes a browser tab | chromium |
| V11 the first touch after a suspended timeout cannot extend the session | chromium |
| V12 invalid saved lock preference falls back to five minutes | chromium |

## [settings-and-help.spec.ts](../e2e/settings-and-help.spec.ts)

| Playwright title | Projects |
| --- | --- |
| H01 @portable legal navigation before unlock preserves draft and contact links omit vault content | chromium, firefox, webkit |
| H02 help is available offline from Settings and lock screen | chromium |
| H03 @portable category creation, rename and confirmed deletion | chromium, firefox, webkit |
| H03-layout shared compact mode and appearance across Home, Search and All cards | chromium |
| H04 app version, support copy and offline update checks | chromium |
| H03 install prompt cancellation and completed installation | chromium |

## [storage.spec.ts](../e2e/storage.spec.ts)

| Playwright title | Projects |
| --- | --- |
| S01 @critical draft and retry after Storage limit reached | chromium |
| S01 @critical draft and retry after Device storage full | chromium |
| S02 storage slider protects usage, defaults to a third and caps at half | chromium |
| S03 V06 reset appearance preserves records, erasure requires password and RESET and closes stale tabs | chromium |
| S02-unavailable @portable saving still works without quota estimates | chromium, firefox, webkit |
| S04 @critical a full device still locks and unsaved edits survive password retry | chromium |

## [visual.spec.ts](../e2e/visual.spec.ts)

| Playwright title | Projects |
| --- | --- |
| U01 wallet, career and action menu | visual |
| U02 dark compact view, settings and narrow search | visual |
| U03 desktop overview | visual |
| U04 tablet overview and dark compact inspector | visual |
| U05 narrow phone list and item options | visual |
| U06 quick save and paste review | visual |
| U07 desktop plans and tablet schedule | visual |
| U08 split settings for profiles and document expiry | visual |
