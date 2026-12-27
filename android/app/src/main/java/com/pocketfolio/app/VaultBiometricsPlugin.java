package com.pocketfolio.app;

import static androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG;

import android.security.keystore.KeyPermanentlyInvalidatedException;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.lifecycle.Lifecycle;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.security.UnrecoverableKeyException;
import java.util.concurrent.atomic.AtomicReference;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;

@CapacitorPlugin(name = "VaultBiometrics")
public class VaultBiometricsPlugin extends Plugin {
    // Capacitor invokes plugin methods on its worker. Android delivers prompt callbacks on main.
    private final AtomicReference<PluginCall> pending = new AtomicReference<>();
    private BiometricPrompt prompt;

    String availability() {
        return switch (BiometricManager.from(getContext()).canAuthenticate(BIOMETRIC_STRONG)) {
            case BiometricManager.BIOMETRIC_SUCCESS -> "ready";
            case BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "not_enrolled";
            case BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "unsupported";
            case BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "update_required";
            // Some older Android versions can only confirm support by trying a CryptoObject.
            case BiometricManager.BIOMETRIC_STATUS_UNKNOWN -> "ready";
            default -> "unavailable";
        };
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("status", availability());
        call.resolve(result);
    }

    @PluginMethod
    public void enroll(PluginCall call) {
        authenticate(call, true);
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        authenticate(call, false);
    }

    @PluginMethod
    public void remove(PluginCall call) {
        if (pending.get() != null) {
            call.reject("Verification in progress", "busy");
            return;
        }
        try {
            new VaultBiometricKey(call.getString("vaultId")).remove();
            call.resolve();
        } catch (GeneralSecurityException | IOException | RuntimeException error) {
            call.reject("Unable to delete biometric key", "remove_failed");
        }
    }

    private void authenticate(PluginCall call, boolean enrolling) {
        if (!pending.compareAndSet(null, call)) {
            call.reject("Verification in progress", "busy");
            return;
        }
        try {
            String status = availability();
            if (!"ready".equals(status)) {
                reject(call, status);
                return;
            }
            VaultBiometricKey key = new VaultBiometricKey(call.getString("vaultId"));
            String wrapped = enrolling ? null : call.getString("wrapped");
            if (!enrolling && wrapped == null) {
                reject(call, "invalidated");
                return;
            }
            begin(call, key, wrapped);
        } catch (KeyPermanentlyInvalidatedException | UnrecoverableKeyException | IllegalArgumentException error) {
            reject(call, "invalidated");
        } catch (GeneralSecurityException | IOException | RuntimeException error) {
            reject(call, "unavailable");
        }
    }

    void begin(PluginCall call, VaultBiometricKey key, String wrapped) throws GeneralSecurityException {
        Cipher cipher = wrapped == null ? key.beginEnrollment() : key.beginUnlock(call.getString("nonce"));
        getBridge().executeOnMainThread(() -> showPrompt(call, key, cipher, wrapped));
    }

    void showPrompt(PluginCall call, VaultBiometricKey key, Cipher cipher, String wrapped) {
        if (pending.get() != call) return;
        if (!getActivity().getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) {
            reject(call, "cancelled");
            return;
        }
        boolean enrolling = wrapped == null;
        try {
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(getContext().getString(enrolling ? R.string.biometric_setup : R.string.biometric_unlock))
                .setAllowedAuthenticators(BIOMETRIC_STRONG)
                .setNegativeButtonText(getContext().getString(enrolling ? R.string.biometric_cancel : R.string.use_vault_password))
                .build();
            present(info, cipher,
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationError(int error, CharSequence message) {
                        reject(call, switch (error) {
                            case BiometricPrompt.ERROR_NEGATIVE_BUTTON, BiometricPrompt.ERROR_USER_CANCELED,
                                BiometricPrompt.ERROR_CANCELED -> "cancelled";
                            case BiometricPrompt.ERROR_LOCKOUT, BiometricPrompt.ERROR_LOCKOUT_PERMANENT -> "locked_out";
                            case BiometricPrompt.ERROR_NO_BIOMETRICS -> "not_enrolled";
                            default -> "unavailable";
                        });
                    }

                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        BiometricPrompt.CryptoObject crypto = result.getCryptoObject();
                        if (crypto == null || crypto.getCipher() != cipher) {
                            reject(call, "unavailable");
                            return;
                        }
                        execute(() -> complete(call, key, cipher, wrapped));
                    }
                });
        } catch (RuntimeException error) {
            reject(call, "unavailable");
        }
    }

    void present(BiometricPrompt.PromptInfo info, Cipher cipher, BiometricPrompt.AuthenticationCallback callback) {
        prompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()), callback);
        prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
    }

    private void complete(PluginCall call, VaultBiometricKey key, Cipher cipher, String wrapped) {
        if (pending.get() != call) return;
        try {
            VaultBiometricKey.Result result = key.finish(cipher, wrapped);
            if (!pending.compareAndSet(call, null)) return;
            JSObject response = new JSObject();
            response.put("secret", result.secret());
            response.put("nonce", result.nonce());
            response.put("wrapped", result.wrapped());
            call.resolve(response);
        } catch (AEADBadTagException | IllegalArgumentException error) {
            reject(call, "invalidated");
        } catch (GeneralSecurityException | RuntimeException error) {
            reject(call, "unavailable");
        }
    }

    private void reject(PluginCall call, String code) {
        if (pending.compareAndSet(call, null)) call.reject("Biometric verification failed", code);
    }

    @Override
    protected void handleOnStop() {
        PluginCall call = pending.get();
        if (call != null) {
            reject(call, "cancelled");
            if (prompt != null) prompt.cancelAuthentication();
        }
        prompt = null;
    }
}
