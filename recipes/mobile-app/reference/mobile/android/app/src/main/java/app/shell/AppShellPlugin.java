package app.shell;

import android.Manifest;
import android.os.Build;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import java.util.Map;
import javax.crypto.Cipher;

/**
 * The page's door to the phone: `window.Capacitor.Plugins.AppShell`. The contract (the same on iOS, AppShellPlugin.swift):
 *
 *   getInfo()                 {version, platform: 'android', biometricAvailable, pushConfigured}
 *   saveSignInKey({key})      keeps the key behind the person's biometrics (prompts once)
 *   readSignInKey()           {key} after a fingerprint or face; {key: null} when none is kept or the person cancels
 *   clearSignInKey()          forgets it
 *   requestPushPermission()   {granted}
 *   getPushToken()            {token}, or null when the build has no Firebase file
 *   events                    pushOpened {url} (a tap; url is a path on the server) and pushReceived {title, body, url, data} (app open)
 */
@CapacitorPlugin(
    name = "AppShell",
    permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications") }
)
public class AppShellPlugin extends Plugin {
    private static AppShellPlugin current;
    private static boolean foreground = false;
    private static String pendingOpened = null;

    private SignInKeyStore keyStore;

    @Override
    public void load() {
        current = this;
        keyStore = new SignInKeyStore(getContext());
        if (pendingOpened != null) {
            String path = pendingOpened;
            pendingOpened = null;
            emitOpened(path);
        }
    }

    @Override
    protected void handleOnResume() {
        foreground = true;
    }

    @Override
    protected void handleOnPause() {
        foreground = false;
    }

    /** A tapped notification asked for this address; held until the plugin is up, then handed to the page. */
    static void queueOpened(String rawUrl) {
        String path = ServerOrigin.pathOf(rawUrl, BuildConfig.SERVER_ORIGIN);
        if (path == null) return;
        if (current != null) current.emitOpened(path);
        else pendingOpened = path;
    }

    /** A push that arrived while the app is open: the page decides what to show. Ignored when the app is in the background. */
    static void deliverReceived(String title, String body, String rawUrl, Map<String, String> data) {
        if (current == null || !foreground) return;
        JSObject event = new JSObject();
        event.put("title", title == null ? "" : title);
        event.put("body", body == null ? "" : body);
        String path = ServerOrigin.pathOf(rawUrl, BuildConfig.SERVER_ORIGIN);
        event.put("url", path == null ? "" : path);
        JSObject payload = new JSObject();
        for (Map.Entry<String, String> entry : data.entrySet()) payload.put(entry.getKey(), entry.getValue());
        event.put("data", payload);
        current.notifyListeners("pushReceived", event, true);
    }

    private void emitOpened(String path) {
        JSObject event = new JSObject();
        event.put("url", path);
        // Kept until the page has a listener: a tap that starts the app arrives before the page is ready.
        notifyListeners("pushOpened", event, true);
    }

    private boolean firebaseConfigured() {
        return !FirebaseApp.getApps(getContext()).isEmpty();
    }

    private boolean biometricAvailable() {
        return BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject result = new JSObject();
        result.put("version", BuildConfig.VERSION_NAME);
        result.put("platform", "android");
        result.put("biometricAvailable", biometricAvailable());
        result.put("pushConfigured", firebaseConfigured());
        call.resolve(result);
    }

    @PluginMethod
    public void saveSignInKey(PluginCall call) {
        String key = call.getString("key");
        if (key == null || key.isEmpty()) {
            call.reject("key is required");
            return;
        }
        if (!biometricAvailable()) {
            call.reject("biometrics are not available");
            return;
        }
        try {
            Cipher cipher = keyStore.cipherForSaving();
            prompt(cipher, call, unlocked -> {
                keyStore.save(unlocked, key);
                call.resolve(new JSObject());
            });
        } catch (Exception e) {
            call.reject("the key could not be saved");
        }
    }

    @PluginMethod
    public void readSignInKey(PluginCall call) {
        try {
            Cipher cipher = keyStore.cipherForReading();
            if (cipher == null) {
                resolveKey(call, null);
                return;
            }
            prompt(cipher, call, unlocked -> resolveKey(call, keyStore.read(unlocked)));
        } catch (Exception e) {
            resolveKey(call, null);
        }
    }

    @PluginMethod
    public void clearSignInKey(PluginCall call) {
        keyStore.clear();
        call.resolve(new JSObject());
    }

    @PluginMethod
    public void requestPushPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState("notifications") == PermissionState.GRANTED) {
            resolveGranted(call, true);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsResult");
    }

    @PermissionCallback
    private void notificationsResult(PluginCall call) {
        resolveGranted(call, getPermissionState("notifications") == PermissionState.GRANTED);
    }

    @PluginMethod
    public void getPushToken(PluginCall call) {
        JSObject result = new JSObject();
        // Never ask Firebase without its file: with no Firebase app, getInstance() throws on the main thread and takes the app down.
        if (!firebaseConfigured()) {
            result.put("token", JSObject.NULL);
            call.resolve(result);
            return;
        }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
            JSObject answer = new JSObject();
            answer.put("token", task.isSuccessful() ? task.getResult() : JSObject.NULL);
            call.resolve(answer);
        });
    }

    private void resolveGranted(PluginCall call, boolean granted) {
        JSObject result = new JSObject();
        result.put("granted", granted);
        call.resolve(result);
    }

    private void resolveKey(PluginCall call, String key) {
        JSObject result = new JSObject();
        result.put("key", key == null ? JSObject.NULL : key);
        call.resolve(result);
    }

    private interface Unlocked {
        void run(Cipher cipher) throws Exception;
    }

    /** Shows the system's biometric prompt for a cipher; the cipher is usable only inside the success callback. */
    private void prompt(Cipher cipher, PluginCall call, Unlocked onUnlocked) {
        getActivity().runOnUiThread(() -> {
            BiometricPrompt.AuthenticationCallback callback = new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    try {
                        onUnlocked.run(result.getCryptoObject().getCipher());
                    } catch (Exception e) {
                        // A failed save rejects; a failed read is "nothing": the person signs in the normal way.
                        if ("saveSignInKey".equals(call.getMethodName())) call.reject("the key could not be saved");
                        else resolveKey(call, null);
                    }
                }

                @Override
                public void onAuthenticationError(int errorCode, CharSequence errString) {
                    // Cancelled, locked out, no biometrics: for a read that is "no key", for a save a refusal.
                    if ("saveSignInKey".equals(call.getMethodName())) call.reject(String.valueOf(errString));
                    else resolveKey(call, null);
                }
            };
            BiometricPrompt biometricPrompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()), callback);
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(getContext().getString(R.string.app_name))
                .setNegativeButtonText(getContext().getString(android.R.string.cancel))
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .build();
            biometricPrompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
        });
    }
}
