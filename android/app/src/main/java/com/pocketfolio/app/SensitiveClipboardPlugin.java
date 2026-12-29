package com.pocketfolio.app;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.os.Build;
import android.os.PersistableBundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.UUID;

@CapacitorPlugin(name = "SensitiveClipboard")
public class SensitiveClipboardPlugin extends Plugin {
    private static final String COPY_TOKEN = "com.pocketfolio.app.COPY_TOKEN";

    @PluginMethod
    public void write(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.isEmpty()) {
            call.reject("Missing clipboard text");
            return;
        }

        String token = UUID.randomUUID().toString();
        ClipData clip = ClipData.newPlainText("Pocket Vault", text);
        PersistableBundle extras = new PersistableBundle();
        extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true);
        extras.putString(COPY_TOKEN, token);
        clip.getDescription().setExtras(extras);
        try {
            getActivity().getSystemService(ClipboardManager.class).setPrimaryClip(clip);
            JSObject result = new JSObject();
            result.put("token", token);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Clipboard write unavailable");
        }
    }

    @PluginMethod
    public void clearIfOwned(PluginCall call) {
        String token = call.getString("token");
        if (token == null || token.isEmpty()) {
            call.reject("Missing clipboard token");
            return;
        }

        try {
            // Check only metadata. Never read another app's clipboard text into the vault.
            ClipboardManager clipboard = getActivity().getSystemService(ClipboardManager.class);
            ClipDescription description = clipboard.getPrimaryClipDescription();
            if (description == null && !getActivity().hasWindowFocus()) {
                call.reject("Clipboard requires an active window");
                return;
            }
            PersistableBundle extras = description == null ? null : description.getExtras();
            if (extras != null && token.equals(extras.getString(COPY_TOKEN))) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    clipboard.clearPrimaryClip();
                } else {
                    clipboard.setPrimaryClip(ClipData.newPlainText("", ""));
                }
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Clipboard clearing unavailable");
        }
    }
}
