package com.pocketfolio.app;

import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.security.UnrecoverableKeyException;
import java.util.Arrays;
import java.util.UUID;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** One non-exportable biometric key per vault. The vault password never crosses the bridge. */
final class VaultBiometricKey {
    private static final String PROVIDER = "AndroidKeyStore";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int SECRET_BYTES = 32;
    private static final int TAG_BITS = 128;
    private static final int IV_BYTES = 12;

    private final String alias;
    private final KeyStore store;

    VaultBiometricKey(String vaultId) throws GeneralSecurityException, IOException {
        if (vaultId == null || !UUID.fromString(vaultId).toString().equals(vaultId)) {
            throw new IllegalArgumentException("Invalid vault ID");
        }
        alias = "pocket-vault.biometric.v1." + vaultId;
        store = KeyStore.getInstance(PROVIDER);
        store.load(null);
    }

    void remove() throws GeneralSecurityException {
        store.deleteEntry(alias);
    }

    Cipher beginEnrollment() throws GeneralSecurityException {
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(
            alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setKeySize(256)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        // Before API 30 an authentication-bound key defaults to one biometric per use.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER);
        generator.init(spec.build());
        Cipher cipher = Cipher.getInstance(TRANSFORMATION);
        cipher.init(Cipher.ENCRYPT_MODE, generator.generateKey());
        return cipher;
    }

    Cipher beginUnlock(String nonce) throws GeneralSecurityException {
        SecretKey key = (SecretKey) store.getKey(alias, null);
        if (key == null) throw new UnrecoverableKeyException();
        Cipher cipher = Cipher.getInstance(TRANSFORMATION);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, decode(nonce, IV_BYTES)));
        return cipher;
    }

    record Result(String secret, String nonce, String wrapped) {}

    // Only the cipher returned by a successful biometric prompt may finish this operation.
    Result finish(Cipher cipher, String wrapped) throws GeneralSecurityException {
        String nonce = encode(cipher.getIV());
        cipher.updateAAD(alias.getBytes(StandardCharsets.UTF_8));
        byte[] secret;
        if (wrapped == null) {
            secret = new byte[SECRET_BYTES];
            new SecureRandom().nextBytes(secret);
        } else {
            secret = cipher.doFinal(decode(wrapped, SECRET_BYTES + TAG_BITS / 8));
        }
        try {
            String ciphertext = wrapped == null ? encode(cipher.doFinal(secret)) : wrapped;
            return new Result(encode(secret), nonce, ciphertext);
        } finally {
            Arrays.fill(secret, (byte) 0);
        }
    }

    private static byte[] decode(String value, int expectedLength) {
        if (value == null || value.length() != 4 * ((expectedLength + 2) / 3)) {
            throw new IllegalArgumentException("Invalid biometric envelope");
        }
        byte[] result = Base64.decode(value, Base64.NO_WRAP);
        if (result.length != expectedLength) throw new IllegalArgumentException("Invalid length");
        return result;
    }

    private static String encode(byte[] bytes) {
        return Base64.encodeToString(bytes, Base64.NO_WRAP);
    }
}
