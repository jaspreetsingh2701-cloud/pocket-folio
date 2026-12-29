# Pocket Vault monetization strategy

**Current app.** Settings → Plans & upgrade shows Free as the current plan and Pocket Vault Pro as coming soon. The link opens https://pocketvault.com/ without vault parameters. Confirm domain ownership and the destination before publishing. No billing, feature limits, account creation or cloud transfers are enabled.

**Planned paid feature.** Optional cloud sync will let users keep their vault up to date across devices. Keep the local vault, offline access and encrypted backup and restore available without an account. Require explicit opt-in and review encryption, device recovery, conflict handling, deletion and privacy disclosures before enabling sync. Pricing and billing frequency are undecided.

The one-time local upgrade and sample prices below are proposals for evaluation after testing. They do not promise lifetime cloud storage.

## Earlier proposal for local features

Keep a useful personal vault free indefinitely. Offer **Pocket Vault Pro** as one permanent, one-time purchase on Android. Charge for time saved when capturing documents, managing several profiles and reusing information. Keep access to the user's own data independent of payment.

Pocket Vault works offline, has no app account and stores information locally. A person may use it only when a document expires, a trip comes up or a form needs filling. A short trial starting at installation could expire before that person needs the app a second time.

## Model comparison

| Model | Benefit | Main trade-off | Decision |
| --- | --- | --- | --- |
| Ads or rewarded videos | Users can avoid a purchase | Short, occasional sessions give few opportunities to show ads. An ad SDK adds data flows to a private vault. | Avoid, including on the home screen and during export |
| Paid download | One price and a simple offer | People must pay before they know whether they trust the product | Skip for the first launch |
| Full trial followed by a hard paywall | Everyone sees all features | People may discover the restriction only when they urgently need a document | Reject |
| Free vault plus one-time Pro | People can build trust and pay for a recurring convenience | New sales must cover future maintenance and support | **First paid experiment** |
| Subscription | Predictable income if users renew | The current offline product offers little ongoing service to justify a recurring charge | Revisit only for an optional service with recurring costs and proven demand |

For example, [Google's Mobile Ads disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure) describes automatic collection of network and device information, interaction events and diagnostics. That extra data flow and disclosure burden make ads a poor fit here.

## What stays free

These are proposed boundaries for a future release. Validate them with testers before changing availability.

| Area | Free forever | One-time Pro |
| --- | --- | --- |
| Access and protection | Offline use, encryption, lock, device unlock where supported, recovery, masking and privacy controls | Same protection |
| Personal records | One new personal profile, all starter cards, custom cards, related cards, fields, categories, search and reminders | Create additional profiles on the same device |
| Files | Attach, preview, share, download and remove files within existing device limits | On-device scanning and text extraction to fill details faster |
| Grab a set | All starter sets and up to three user-created sets per profile | Create more custom sets and use advanced reusable workflows |
| Portability | Full encrypted backup and restore, selective export, basic PDF and copying | Optional branded or batch PDF layouts if later built and requested |
| Appearance | Light and dark themes, card and compact layouts, accessibility options and existing leather colours | Future optional design packs if demand warrants them |

Do not sell storage that belongs to the user. The app's quota, attachment size constraints and cleanup controls apply equally to both plans. Extra profiles are organizational spaces within one vault, not separate security boundaries.

### Protect existing users

- Never hide, delete or freeze saved profiles, sets, files or scan results. Preserve viewing, editing, switching, reuse, export and deletion after any trial, refund, reinstall or backup restore.
- Apply a creation limit only when someone requests an additional item. Imported records and starter sets must never block a restore. Explain limits before the user starts work.
- Keep the full test experience available to testers during testing. Before a commercial rollout, communicate changes and decide how to recognize early testers without using vault contents as proof of eligibility.
- Keep purchase status separate from encrypted records. Restoring a purchase must not overwrite a vault. Restoring a backup must not transfer a purchase.

## When to offer Pro

1. Let the user set up the vault, add details and complete their first useful task without interruption.
2. Show a small Pro label beside a paid action. Offer the upgrade when someone requests a second profile, a fourth custom set or more scans after a sample. Also make it discoverable in Settings.
3. Show a short benefit statement, the full localized price, supported platform, **Buy once**, **Restore purchase** and **Continue free**. Return to the same task after a successful purchase. Preserve the draft if checkout is cancelled or fails.
4. Never interrupt launch, unlock, recovery, storage cleanup, viewing a document, export or backup. Avoid countdowns and repeated prompts.

Example prompt for a second profile

> **Keep another person's details organized**
>
> Create additional profiles, scan documents and save more custom sets. Pay once for Pro on Android. Your existing vault stays available for free.
>
> **Unlock Pro for ₹499** · Restore purchase · Continue free

### Trial alternative

Start with **three successful on-device scans** as a free sample, without a payment method. Count only results the user accepts and saves. Failed scans, discarded results and failed saves should cost nothing. Keep manual entry and file attachment available afterwards. Treat the counter as a local convenience, with no device fingerprinting.

If testers still cannot judge the value, compare that sample with an **opt-in 14-day Pro preview** starting at the first paid action. Try one offer at a time. Show the end date before activation. No automatic charge or renewal. At the end, keep the free tier and all previously saved work available. A one-time purchase always needs an explicit checkout.

## Pricing and viability

India and Android are planning assumptions based on the current product, not a confirmed launch market. **₹499 once** is a starting hypothesis. Compare ₹299, ₹499 and ₹799 in separate, clearly hypothetical interviews after product testing. Ask people what they would use, which capability justifies the price and what would stop them buying. Do not present these prices as market benchmarks.

For illustration, with 1,000 new people who have already saved and reused a detail, the gross receipts at ₹499 would be as follows.

| Purchase rate | Purchases | Gross receipts |
| --- | ---: | ---: |
| 1% | 10 | ₹4,990 |
| 3% | 30 | ₹14,970 |
| 5% | 50 | ₹24,950 |

These are scenarios, not forecasts or recurring revenue. Compare actual proceeds after store fees, taxes, refunds and support costs. At equal reach, ₹299 needs about 67% more purchases than ₹499 to produce the same gross receipts. Use actual net proceeds per buyer to calculate how many new purchases cover monthly maintenance. Do not promise that the one-time price includes future hosted services.

## Distribution and offline behavior

- **Android through Google Play.** Start with a [non-consumable one-time product](https://developer.android.com/google/play/billing/one-time-products). Use Google Play Billing for the digital upgrade under the [Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en). Recheck applicable country rules at launch.
- **Browser and installed PWA.** Keep the web test build unrestricted until a separate distribution decision. Do not advertise cross-platform purchase rights. Before selling Android Pro, decide whether the web version will remain a free companion or have its own purchase and restore mechanism. Explain any differences before checkout. A browser vault cannot infer Play ownership from a backup.
- **Purchase lifecycle.** Follow the [billing integration guide](https://developer.android.com/google/play/billing/integrate). Verify a completed purchase, grant it once, acknowledge it and support restoration with the purchasing store account. Pending, cancelled and interrupted payments must never create a second charge or lose a draft.
- **Offline use.** Cache confirmed ownership locally. Never block startup on billing. Keep the last confirmed access during outages and reconcile when connected. A reinstall may require an online purchase restore. A confirmed refund may stop new Pro actions while preserving all existing data.
- **Architecture decision before billing.** Google recommends [server-side purchase verification](https://developer.android.com/google/play/billing/security). The current product has no backend. Evaluate a narrowly scoped receipt verifier against the privacy and operating costs before approving implementation. Keep purchase tokens and store identifiers separate from vault contents. Never send personal records, filenames, scans, passwords, keys or backups to a payment or measurement service.

## Rollout and decision gates

### 1. Finish product testing first

- [ ] Complete the [wallet test checklist](WALLET_UPDATES_TEST_CHECKLIST.md) on supported phones and the browser/PWA. Verify cold start, offline relaunch, updates, lock and recovery.
- [ ] Verify encrypted backup and restore across devices and platforms with multiple profiles, nested cards and attachments. Test low storage, interrupted writes, cleanup, reset and retry using disposable data.
- [ ] Resolve data loss, privacy, offline access and launch blockers. Record sign-off before introducing any commercial restriction.

### 2. Validate the offer after sign-off

- [ ] Interview occasional users and people managing several profiles. Confirm that the free tier handles a complete personal workflow and identify which Pro capability earns a purchase.
- [ ] Test pricing and the sample offer using mock checkout screens. Select one price, one offer and explicit platform terms. Revisit the proposal if participants cannot explain what they retain for free.
- [ ] Review verification architecture, store policy, refund handling, privacy disclosures and support ownership before starting billing development.

### 3. Test billing separately before charging

- [ ] Use [Play license testers and test tracks](https://developer.android.com/google/play/billing/test). Cover success, cancellation, pending payment, duplicate callbacks, interrupted checkout, refunds, offline use, reinstall and store-account changes.
- [ ] Confirm an over-limit backup restores fully, an expired preview preserves existing work and a billing outage never delays unlock. Require a way to disable upgrade prompts without removing paid access.
- [ ] Start a limited rollout only after billing QA passes. Pause sales on any lost access, duplicate charge or failed paid restore.

### 4. Measure and decide

Use aggregate store reports for proceeds, refunds and purchases. Use consenting research cohorts for the share of activated users who buy within 30 days and whether they return to reuse saved details. Keep denominators consistent. Store downloads alone cannot measure activation. Do not add tracking SDKs or log vault contents.

Review the results after a complete 30-day cohort. Compare net proceeds per activated user, successful restores, refund reasons and support time. If uptake is weak, improve the paid workflow or adjust the price before considering tighter limits. If people fear losing access, revise the offer before expanding it.
