package app.shell;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * The long-lived sign-in key, kept so that only the person's finger or face can bring it back.
 *
 * It is encrypted with an AES key that lives in the Android Keystore and may be used only after a biometric
 * authentication (BiometricPrompt with a CryptoObject, for every single use). The encrypted key and its IV sit in
 * private preferences; without the Keystore key they are noise. A new fingerprint or face enrolled on the phone
 * invalidates the Keystore key, and the stored key is then forgotten: the person signs in the normal way once.
 */
final class SignInKeyStore {
    private static final String ALIAS = "app_shell_sign_in_key";
    private static final String PREFS = "app_shell_sign_in";
    private static final String CIPHERTEXT = "ciphertext";
    private static final String IV = "iv";

    private final SharedPreferences prefs;

    SignInKeyStore(Context context) {
        prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    boolean hasKey() {
        return prefs.contains(CIPHERTEXT) && prefs.contains(IV);
    }

    /** A cipher that encrypts, to be unlocked by a biometric prompt. Replaces any key from before. */
    Cipher cipherForSaving() throws GeneralSecurityException {
        clear();
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        } else {
            spec.setUserAuthenticationValidityDurationSeconds(-1);
        }
        generator.init(spec.build());
        SecretKey key = generator.generateKey();
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        return cipher;
    }

    /** Keeps the key, encrypted by the cipher the biometric prompt unlocked. */
    void save(Cipher unlocked, String key) throws GeneralSecurityException {
        byte[] encrypted = unlocked.doFinal(key.getBytes(StandardCharsets.UTF_8));
        prefs.edit()
            .putString(CIPHERTEXT, Base64.encodeToString(encrypted, Base64.NO_WRAP))
            .putString(IV, Base64.encodeToString(unlocked.getIV(), Base64.NO_WRAP))
            .apply();
    }

    /** A cipher that decrypts, to be unlocked by a biometric prompt; null when nothing is kept or the phone's biometrics changed. */
    Cipher cipherForReading() throws GeneralSecurityException {
        if (!hasKey()) return null;
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            SecretKey key = (SecretKey) store.getKey(ALIAS, null);
            if (key == null) {
                clear();
                return null;
            }
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            byte[] iv = Base64.decode(prefs.getString(IV, ""), Base64.NO_WRAP);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            return cipher;
        } catch (KeyPermanentlyInvalidatedException e) {
            clear();
            return null;
        } catch (java.io.IOException e) {
            throw new GeneralSecurityException(e);
        }
    }

    String read(Cipher unlocked) throws GeneralSecurityException {
        byte[] encrypted = Base64.decode(prefs.getString(CIPHERTEXT, ""), Base64.NO_WRAP);
        return new String(unlocked.doFinal(encrypted), StandardCharsets.UTF_8);
    }

    void clear() {
        prefs.edit().clear().apply();
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            if (store.containsAlias(ALIAS)) store.deleteEntry(ALIAS);
        } catch (Exception ignored) {
            // Nothing to delete, or the Keystore is unavailable: the stored ciphertext is gone either way.
        }
    }
}
