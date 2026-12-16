# Wallet updates — manual test checklist

Use this checklist to verify the ID, Pay, EPF, Work, and vault-recovery changes in PR #30.

**Test with synthetic data only.** Do not enter real identity numbers, UANs, salary details, or recovery keys while testing.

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
