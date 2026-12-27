package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.content.Context;
import androidx.biometric.BiometricPrompt;
import androidx.test.core.app.ActivityScenario;
import com.getcapacitor.PluginCall;
import java.security.GeneralSecurityException;
import java.security.UnrecoverableKeyException;
import java.util.UUID;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.junit.Test;

public class BiometricBridgeTest {
    private final String id = UUID.randomUUID().toString();

    private TestCall request() {
        return new TestCall().with("vaultId", id);
    }

    @Test
    public void missingKeyAndMalformedIdsDoNotStartPrompts() throws Exception {
        VaultBiometricsPlugin plugin = new VaultBiometricsPlugin() {
            @Override String availability() { return "ready"; }
        };
        TestCall bad = new TestCall().with("vaultId", "invalid");
        plugin.remove(bad);
        assertEquals("remove_failed", bad.code);
        TestCall remove = request();
        plugin.remove(remove);
        assertNotNull(remove.result);
        TestCall missing = request();
        plugin.unlock(missing);
        assertEquals("invalidated", missing.code);
        TestCall stale = request().with("wrapped", "stale");
        plugin.unlock(stale);
        assertEquals("invalidated", stale.code);
        VaultBiometricKey key = new VaultBiometricKey(id);
        assertThrows(UnrecoverableKeyException.class, () -> key.beginUnlock(null));
    }

    @Test
    public void enrollmentRequiresAndroidKeystoreAndCleansUp() throws Exception {
        VaultBiometricKey key = new VaultBiometricKey(id);
        try {
            // Android may refuse to generate the key on an unenrolled emulator.
            assertNotNull(key.beginEnrollment());
        } catch (java.security.InvalidAlgorithmParameterException | IllegalStateException unavailable) {
            assertThrows(UnrecoverableKeyException.class, () -> key.beginUnlock(null));
        } finally {
            key.remove();
        }
    }

    @Test
    public void unavailableSensorReleasesRequestForRetry() {
        VaultBiometricsPlugin plugin = new VaultBiometricsPlugin() {
            @Override String availability() { return "not_enrolled"; }
        };
        TestCall setup = request();
        plugin.enroll(setup);
        assertEquals("not_enrolled", setup.code);
        TestCall retry = request();
        plugin.unlock(retry);
        assertEquals("not_enrolled", retry.code);
    }

    // Only the test owns this ephemeral key. Real prompts use AndroidKeyStore.
    private static final class PromptHarness extends VaultBiometricsPlugin {
        final MainActivity host;
        SecretKey secret;
        byte[] iv;
        Cipher active;
        BiometricPrompt.AuthenticationCallback callback;

        PromptHarness(MainActivity host) {
            this.host = host;
        }

        @Override public Context getContext() { return host; }
        @Override public MainActivity getActivity() { return host; }
        @Override public void execute(Runnable action) { action.run(); }
        @Override String availability() { return "ready"; }

        @Override
        void begin(PluginCall call, VaultBiometricKey key, String wrapped) throws GeneralSecurityException {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            if (wrapped == null) {
                secret = KeyGenerator.getInstance("AES").generateKey();
                cipher.init(Cipher.ENCRYPT_MODE, secret);
                iv = cipher.getIV();
            } else {
                cipher.init(Cipher.DECRYPT_MODE, secret, new GCMParameterSpec(128, iv));
            }
            showPrompt(call, key, cipher, wrapped);
        }

        @Override
        void present(BiometricPrompt.PromptInfo info, Cipher cipher, BiometricPrompt.AuthenticationCallback listener) {
            assertEquals(androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG, info.getAllowedAuthenticators());
            active = cipher;
            callback = listener;
        }

        void approve() {
            callback.onAuthenticationSucceeded(new BiometricPrompt.AuthenticationResult(
                new BiometricPrompt.CryptoObject(active), BiometricPrompt.AUTHENTICATION_RESULT_TYPE_BIOMETRIC));
        }
    }

    @Test
    public void authenticatedRoundTripAndInvalidEnvelope() {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                PromptHarness plugin = new PromptHarness(activity);
                TestCall setup = request();
                plugin.enroll(setup);
                assertNull(setup.result);
                plugin.approve();
                String wrapped = setup.result.getString("wrapped");
                TestCall unlock = request().with("wrapped", wrapped);
                plugin.unlock(unlock);
                plugin.approve();
                assertEquals(setup.result.getString("secret"), unlock.result.getString("secret"));
                TestCall truncated = request().with("wrapped", "short");
                plugin.unlock(truncated);
                plugin.approve();
                assertEquals("invalidated", truncated.code);
                assertNull(truncated.result);
            });
        }
    }

    @Test
    public void concurrentAndCancelledRequestsNeverReceiveSecrets() {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                PromptHarness plugin = new PromptHarness(activity);
                TestCall pending = request();
                plugin.enroll(pending);
                TestCall concurrent = request();
                plugin.unlock(concurrent);
                assertEquals("busy", concurrent.code);
                TestCall deletion = request();
                plugin.remove(deletion);
                assertEquals("busy", deletion.code);
                plugin.handleOnStop();
                plugin.approve();
                assertEquals("cancelled", pending.code);
                assertNull(pending.result);
                checkFailure(plugin, BiometricPrompt.ERROR_USER_CANCELED, "cancelled");
                checkFailure(plugin, BiometricPrompt.ERROR_LOCKOUT, "locked_out");
                checkFailure(plugin, BiometricPrompt.ERROR_NO_BIOMETRICS, "not_enrolled");
                checkFailure(plugin, BiometricPrompt.ERROR_HW_UNAVAILABLE, "unavailable");
                TestCall missingCipher = request();
                plugin.enroll(missingCipher);
                plugin.callback.onAuthenticationSucceeded(new BiometricPrompt.AuthenticationResult(
                    null, BiometricPrompt.AUTHENTICATION_RESULT_TYPE_BIOMETRIC));
                assertEquals("unavailable", missingCipher.code);
                assertNull(missingCipher.result);
            });
        }
    }

    private void checkFailure(PromptHarness plugin, int error, String code) {
        TestCall call = request();
        plugin.enroll(call);
        plugin.callback.onAuthenticationError(error, "test");
        assertEquals(code, call.code);
        assertNull(call.result);
    }
}
