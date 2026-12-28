# Pocket Vault test coverage

Run from the repository root with Node 24 and the pnpm version pinned by the project.

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install --only-shell chromium
git fetch origin main
$env:COVERAGE_BASE = "origin/main"
pnpm coverage
Remove-Item Env:COVERAGE_BASE
```

The full web run builds production assets for offline checks, runs Vitest with V8, builds a separate instrumented application under `coverage/www` and runs the Chromium journeys on port 4183. The instrumented build is never packaged in the PWA or APK. Avoid using real vault data with any test server.

| Task | Command |
| --- | --- |
| Unit and React tests | `pnpm test` |
| Focused regression | `pnpm exec vitest run security passkeys vaultResume backupIntegrity encryptedBackup deviceUnlock` |
| Unit and component coverage | `pnpm coverage:unit` |
| Run Vitest and refresh README badges | `pnpm test:coverage` |
| Refresh browser hits after a production build | `pnpm coverage:browser` |
| Combine the latest web measurements | `pnpm coverage:report` |
| Include the native report | `node scripts/coverage.mjs --android` |

Use the full run after changing source code. The report command reuses existing counters, so mixing results from different revisions is invalid. Changed-line checks compare committed changes from the merge base to HEAD when `COVERAGE_BASE` is set. A run with no changed executable lines omits that row.

## Baseline and required minimums

The baseline uses the original 92 tests and the original Chromium journeys before adding coverage-driven cases. It uses the final browser collector, including same-tab reloads. V8 alone initially covered 1,055 of 4,245 web lines (24.85%). The combined web baseline was 3,534 of 4,245 lines (83.25%).

| Area | Original web line coverage | Required |
| --- | ---: | ---: |
| Security core | 91.30% | 100% |
| Security including web access screens and device bridges | 87.26% | 95% |
| Backup including database and restore screens | 88.13% | 95% |
| Web logic | 92.38% | 90% |
| React screens and components | 77.77% | 80% |
| Android Java | Separate native report | 85% |
| Overall | Web plus Java in CI | 85% |
| Changed executable lines | Per comparison | 90% |

The initial JaCoCo run on commit `332e1b9` reported 80 covered and 193 missed class lines across the app's Java classes. The threshold uses unique lines by source file, avoiding double counting nested classes. The web security and backup rows overlap with logic and React. Each line counts only once in the overall result.

## Reading the results

The README shows the latest committed Vitest snapshot and the live status of CI on main. Run `pnpm test:coverage` and commit README changes alongside tests. This command reads the V8 JSON summary and the count of passing tests from the same successful run. GitHub reports stale badges as a warning and publishes unit metrics separately from the combined line gates. The detailed test JSON stays local to the runner.

- `coverage/unit/html/index.html` and `coverage/unit/lcov.info` report Vitest alone, including functions and branches. A unit percentage and a combined percentage measure different test sets.
- `coverage/lcov.info` contains the union of V8 line hits and Istanbul hits on the same executable source lines from Chromium. The collector carries line numbers across reloads. It does not collect DOM snapshots, credentials, field contents or screenshots.
- `coverage/android/html/index.html` and `coverage/android/jacoco.xml` combine local JVM and emulator execution data. Only app Java classes are included.
- `coverage/report/summary.md` and `coverage/report/results.json` show the measured line counts and goals. [The report script](../scripts/coverage.mjs) defines the groups and fails on any missed goal, missing required report or unmatched browser coverage. Percentages are rounded down to two decimals.
- Firefox, WebKit and visual comparisons use production builds. They run independently and do not inflate the line totals.

## Android

The [CI workflow](../.github/workflows/ci.yml) runs the instrumented tests on a disposable Android 15 emulator. For local replication use the [Android setup](ANDROID_DEVELOPMENT.md) and an empty test emulator with no other device attached. Installing a debug APK on a personal device can conflict with an existing installation.

```powershell
pnpm android:sync
Set-Location android
.\gradlew.bat -PvaultCoverage :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest
adb install -t app/build/outputs/apk/debug/app-debug.apk
adb install -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w -e coverage true -e coverageFile /data/data/com.pocketfolio.app/files/coverage.ec com.pocketfolio.app.test/androidx.test.runner.AndroidJUnitRunner
Set-Location ..
```

Check for `OK` and a nonzero test count. Use the following binary-safe capture from the repository root. This avoids PowerShell text conversion of JaCoCo execution data.

```powershell
node -e "const data = require('node:child_process').execFileSync('adb',['exec-out','run-as','com.pocketfolio.app','cat','files/coverage.ec']);require('node:fs').writeFileSync('android/app/build/device.ec',data)"
.\android\gradlew.bat -p android -PvaultCoverage :app:vaultCoverageReport
node scripts/coverage.mjs --android
```

The emulator tests check Keystore availability, invalidation, busy and cancelled requests, backup picker and sharing behavior. Successful biometric prompt callbacks use a test harness with an ephemeral key. A real fingerprint or face, password fallback, backgrounding and actual file providers still require the [phone checklist](PHASE_1_MOBILE.md).

## GitHub setup

The **Coverage thresholds** job combines the two test jobs and writes a summary before the optional integrations. Download `combined-coverage` for LCOV, JaCoCo XML and the summary. The `web-coverage` and `android-coverage` artifacts include their HTML reports. Configure branch protection to require **Coverage thresholds** if merging must be blocked by failures.

Optional services require repository administrator configuration in GitHub Settings → Secrets and variables → Actions.

- [Codecov](https://github.com/codecov/codecov-action) uses the repository secret `CODECOV_TOKEN`. Only the combined LCOV and JaCoCo XML reports are selected.
- [SonarQube Cloud](https://github.com/SonarSource/sonarqube-scan-action) uses secret `SONAR_TOKEN` and variables `SONAR_ORGANIZATION` and `SONAR_PROJECT_KEY`. Import the repository and use CI analysis. The scanner analyzes web and Android sources with the coverage reports and compiled app classes.

Keep tokens out of the repository. Without credentials these publishing steps are skipped. The GitHub line checks remain active. An executed line alone does not establish correctness, privacy or release readiness.
