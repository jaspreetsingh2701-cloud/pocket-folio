package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.provider.CalendarContract;
import android.content.pm.ApplicationInfo;
import android.content.pm.ProviderInfo;
import android.os.SystemClock;
import android.view.WindowManager;
import androidx.core.content.FileProvider;
import androidx.test.core.app.ActivityScenario;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class VaultAppTest {
    private final Context context = ApplicationProvider.getApplicationContext();

    @Test
    public void vaultWindowIsSecureAndPrintBridgeRejectsEmptyContent() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            app.onActivity(activity -> assertTrue((activity.getWindow().getAttributes().flags
                & WindowManager.LayoutParams.FLAG_SECURE) != 0));
            waitFor(app, "document.querySelector('#vault-password') !== null");
            waitFor(app, "!!window.Capacitor?.Plugins?.VaultPrint");
            evaluate(app, "window.Capacitor.nativePromise('VaultPrint','print',{html:''}).catch(() => window.invalidPrintRejected = true)");
            waitFor(app, "window.invalidPrintRejected === true");
        }
    }

    @Test
    public void installedPackageHasVaultIdentityAndLauncher() {
        assertEquals("com.pocketfolio.app", context.getPackageName());
        assertEquals("Pocket Vault", context.getString(R.string.app_name));
        assertNotNull(context.getPackageManager().getLaunchIntentForPackage(context.getPackageName()));
    }

    @Test
    public void installedVaultOptsOutOfAutomaticBackupAndCleartextTraffic() {
        int flags = context.getApplicationInfo().flags;
        assertEquals(0, flags & ApplicationInfo.FLAG_ALLOW_BACKUP);
        assertEquals(0, flags & ApplicationInfo.FLAG_USES_CLEARTEXT_TRAFFIC);
    }

    @Test
    public void calendarHandoffIncludesJustTheFourDraftValues() {
        long start = 1800000000000L;
        long end = start + 1800000L;
        Intent draft = DeviceCalendarPlugin.calendarDraft(start, end, "Visit", "Clinic");
        assertEquals(Intent.ACTION_INSERT, draft.getAction());
        assertEquals(CalendarContract.Events.CONTENT_URI, draft.getData());
        assertEquals(4, draft.getExtras().size());
        assertEquals(start, draft.getLongExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, -1));
        assertEquals(end, draft.getLongExtra(CalendarContract.EXTRA_EVENT_END_TIME, -1));
        assertEquals("Visit", draft.getStringExtra(CalendarContract.Events.TITLE));
        assertEquals("Clinic", draft.getStringExtra(CalendarContract.Events.EVENT_LOCATION));
    }

    @Test
    public void fileProviderOnlyExposesTheBackupFolder() {
        String authority = context.getPackageName() + ".fileprovider";
        ProviderInfo provider = context.getPackageManager().resolveContentProvider(authority, 0);
        assertNotNull(provider);
        assertFalse(provider.exported);
        assertTrue(provider.grantUriPermissions);
        File cache = context.getCacheDir();
        File backup = new File(cache, "encrypted-backups/sample.pfolio");
        assertEquals("content", FileProvider.getUriForFile(context, authority, backup).getScheme());
        assertThrows(IllegalArgumentException.class, () ->
            FileProvider.getUriForFile(context, authority, new File(cache, "unrelated.png")));
    }

    @Test
    public void bundledAppOpensAndAndroidBackDismissesThePrivacySheet() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "document.querySelector('#vault-password') !== null");
            waitFor(app, "document.documentElement.dataset.platformLaunch === 'true'");
            evaluate(app, "Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Privacy').click()");
            waitFor(app, "!!document.querySelector('dialog[open][aria-label=\"Privacy Policy\"]')");
            if ("tablet".equals(InstrumentationRegistry.getArguments().getString("layout"))) {
                waitFor(app, "window.innerWidth >= 760");
            }
            evaluate(app, """
                (async () => {
                  const html = await (await fetch('/privacy.html')).text();
                  const page = new DOMParser().parseFromString(html, 'text/html');
                  const revision = document.querySelector('dialog[open] .support-article small');
                  window.policyMatches = !!revision?.textContent &&
                    revision.textContent === page.querySelector('main small')?.textContent &&
                    document.documentElement.scrollWidth <= window.innerWidth + 1;
                })()
                """);
            waitFor(app, "window.policyMatches === true");
            app.onActivity(activity -> activity.getOnBackPressedDispatcher().onBackPressed());
            waitFor(app, "!document.querySelector('dialog[open]') && !!document.querySelector('#vault-password')");
        }
    }

    @Test
    public void savedLanguageAppliesBeforeUnlockWithoutStartingSpeech() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "!!document.querySelector('#vault-password') && !!window.Capacitor?.Plugins?.VaultSpeech");
            try {
                for (String language : new String[]{"hi", "ur", "ar", "fr", "es"}) {
                    String direction = language.equals("ur") || language.equals("ar") ? "rtl" : "ltr";
                    evaluate(app, "localStorage.setItem('pocket-folio-language', JSON.stringify({app:'"
                            + language + "', speech:'auto'})); location.reload()");
                    waitFor(app, """
                        document.documentElement.lang === '%lang' && document.documentElement.dir === '%dir' &&
                        !!document.querySelector('#vault-password') &&
                        !document.querySelector('.vault-language, .voice-button') &&
                        document.documentElement.scrollWidth <= window.innerWidth + 1
                        """.replace("%lang", language).replace("%dir", direction));
                }
            } finally {
                evaluate(app, "localStorage.removeItem('pocket-folio-language'); location.reload()");
                waitFor(app, "document.documentElement.lang === 'en' && !!document.querySelector('#vault-password')");
            }
        }
    }

    @Test
    public void bundledPagesApplyPolicyAndDropLegacySessionOnReload() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "!!document.querySelector('#vault-password')");
            waitFor(app, """
                document.querySelector('meta[http-equiv="Content-Security-Policy"]')
                    ?.content.includes("script-src 'self' 'wasm-unsafe-eval'") &&
                document.querySelector('meta[name="referrer"]')?.content === 'no-referrer'
                """);
            evaluate(app, """
                sessionStorage.setItem('pocket-folio-session:legacy', 'test-only');
                sessionStorage.setItem('pocket-folio-activity:legacy', '123');
                window.beforeReload = true;
                """);
            app.onActivity(activity -> activity.getBridge().getWebView().reload());
            waitFor(app, """
                !window.beforeReload && !!document.querySelector('#vault-password') &&
                sessionStorage.getItem('pocket-folio-session:legacy') === null &&
                sessionStorage.getItem('pocket-folio-activity:legacy') === null &&
                window.Capacitor?.isNativePlatform?.()
                """);
        }
    }

    @Test
    public void webViewRejectsOlderClientsThatCouldOverwriteTheVault() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "!!document.querySelector('#vault-password')");
            evaluate(app, """
                const legacy = indexedDB.open('pocket-folio', 2);
                legacy.onerror = event => {
                    event.preventDefault();
                    window.legacyWriterBlocked = legacy.error.name === 'VersionError';
                };
                legacy.onsuccess = () => legacy.result.close();
                """);
            waitFor(app, "window.legacyWriterBlocked === true");
        }
    }

    @Test
    public void freshInstallVerifiesBackupWithoutCreatingAVault() throws Exception {
        // Synthetic single-card export from the web app, packaged only in the test APK.
        String archive;
        try (var input = InstrumentationRegistry.getInstrumentation().getContext()
                .getAssets().open("backup-v3.json")) {
            archive = new String(input.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        }
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "!!document.querySelector('#vault-password')");
            evaluate(app, """
                window.tapButton = text => Array.from(document.querySelectorAll('button'))
                    .find(b => b.textContent.trim() === text).click();
                tapButton('Restore a backup');
                """);
            waitFor(app, "!!document.querySelector('input[type=file]')");
            evaluate(app, """
                const transfer = new DataTransfer();
                transfer.items.add(new File([JSON.stringify(%s)], 'test.pfolio'));
                const picker = document.querySelector('input[type=file]');
                picker.files = transfer.files;
                picker.dispatchEvent(new Event('change', {bubbles: true}));
                """.formatted(archive));
            waitFor(app, "!!document.querySelector('#backup-password')");
            evaluate(app, """
                const password = document.querySelector('#backup-password');
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
                    .set.call(password, 'Android sample only');
                password.dispatchEvent(new Event('input', {bubbles: true}));
                """);
            evaluate(app, "tapButton('Verify backup')");
            waitFor(app, "document.body.innerText.includes('Backup verified')");
            waitFor(app, "document.body.innerText.includes('Cards 1')");
            evaluate(app, "tapButton('Done')");
            evaluate(app, "tapButton('Back to setup')");
            waitFor(app, "document.body.innerText.includes('Create your vault')");
        }
    }

    @Test
    public void sensitiveClipboardHidesPreviewsAndClearsOnlyItsOwnCopy() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "document.hasFocus() && !!document.querySelector('#vault-password')");
            awaitClipboard(app, null, false);
            evaluate(app, """
                window.copySample = async () => {
                    window.token = null;
                    const result = await Capacitor.nativePromise('SensitiveClipboard', 'write', {text:'Test copy'});
                    window.token = result.token;
                };
                window.clearSample = async () => {
                    window.finishedClear = false;
                    await Capacitor.nativePromise('SensitiveClipboard', 'clearIfOwned', {token:window.token});
                    window.finishedClear = true;
                };
                copySample()
                """);
            waitFor(app, "!!window.token");
            ClipDescription description = awaitClipboard(app, "Pocket Vault", true);
            assertTrue(description.getExtras().getBoolean(ClipDescription.EXTRA_IS_SENSITIVE));
            evaluate(app, "clearSample()");
            waitFor(app, "window.finishedClear");
            awaitClipboard(app, null, true);

            evaluate(app, "copySample()");
            waitFor(app, "!!window.token");
            awaitClipboard(app, "Pocket Vault", true);
            app.onActivity(activity -> activity.getSystemService(ClipboardManager.class)
                .setPrimaryClip(ClipData.newPlainText("Other", "Test replacement")));
            awaitClipboard(app, "Other", true);
            evaluate(app, "clearSample()");
            waitFor(app, "window.finishedClear");
            awaitClipboard(app, "Other", true);
        }
    }

    // WebView focus alone does not guarantee that Android grants clipboard access.
    private static ClipDescription awaitClipboard(ActivityScenario<MainActivity> app,
            String expectedLabel, boolean checkLabel) {
        AtomicReference<ClipDescription> clip = new AtomicReference<>();
        AtomicReference<String> state = new AtomicReference<>();
        long deadline = SystemClock.elapsedRealtime() + 8000;
        do {
            app.onActivity(activity -> {
                if (!activity.hasWindowFocus()) {
                    state.set("window not focused");
                    return;
                }
                ClipboardManager clipboard = activity.getSystemService(ClipboardManager.class);
                ClipDescription current = clipboard.getPrimaryClipDescription();
                boolean matches = expectedLabel == null
                    ? current == null && !clipboard.hasPrimaryClip()
                    : current != null && expectedLabel.equals(current.getLabel());
                clip.set(current);
                state.set(!checkLabel || matches ? "ready" : current == null ? "no clip" : "different clip");
            });
            if ("ready".equals(state.get())) return clip.get();
            SystemClock.sleep(100);
        } while (SystemClock.elapsedRealtime() < deadline);
        throw new AssertionError("Expected " + expectedLabel + " while focused, got " + state.get());
    }

    @Test
    public void nativeBridgeReportsAvailabilityAndRejectsInvalidHandoffs() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            waitFor(app, "document.querySelector('#vault-password') !== null");
            evaluate(app, """
                (async () => {
                  const invoke = (plugin, method, options) => Capacitor.nativePromise(plugin, method, options);
                  const { status } = await invoke('VaultBiometrics', 'status', {});
                  const rejected = async (plugin, method, args) => {
                    try { await invoke(plugin, method, args); return false; }
                    catch (error) { return error.code !== 'UNIMPLEMENTED'; }
                  };
                  const info = await invoke('AppInfo', 'getInfo', {});
                  const bundled = await (await fetch('/version.json')).json();
                  window.bridgeChecks = !!status && info.debug && info.updatedAt > 0 &&
                    ['internal', 'production'].includes(bundled.channel) &&
                    info.version === bundled.version && info.build === bundled.build &&
                    await rejected('SensitiveClipboard', 'write', {text:''}) &&
                    await rejected('SensitiveClipboard', 'clearIfOwned', {}) &&
                    await rejected('DeviceCalendar', 'open', {startsAt:1800000000000, endsAt:1799999999999}) &&
                    await rejected('DeviceBackup', 'append', {offset:1, data:'YQ=='}) &&
                    await rejected('DeviceBackup', 'deliver', {size:1, destination:'save'});
                })()
                """);
            waitFor(app, "window.bridgeChecks === true");
        }
    }

    private static void waitFor(ActivityScenario<MainActivity> app, String condition) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 30000;
        do {
            if ("true".equals(evaluate(app, condition))) return;
            SystemClock.sleep(150);
        } while (SystemClock.elapsedRealtime() < deadline);
        String state = evaluate(app, """
            JSON.stringify({
              ready: document.readyState,
              launch: document.documentElement.dataset.platformLaunch,
              dialog: document.querySelector('dialog[open]')?.getAttribute('aria-label'),
              back: history.state?.vaultBack,
              platform: window.Capacitor?.getPlatform?.()
            })
            """);
        fail("Timed out waiting for " + condition + " in " + state);
    }

    private static String evaluate(ActivityScenario<MainActivity> app, String script) throws Exception {
        CompletableFuture<String> answer = new CompletableFuture<>();
        app.onActivity(activity -> activity.getBridge().getWebView()
            .evaluateJavascript(script, answer::complete));
        return answer.get(10, TimeUnit.SECONDS);
    }
}
