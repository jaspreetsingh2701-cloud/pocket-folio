package com.pocketfolio.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppInfoPlugin.class);
        registerPlugin(VaultSpeechPlugin.class);
        registerPlugin(DeviceCalendarPlugin.class);
        registerPlugin(SensitiveClipboardPlugin.class);
        registerPlugin(DeviceBackupPlugin.class);
        registerPlugin(VaultBiometricsPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                // WebView can skip same-document history entries with no user gesture.
                // Give the active React sheet or screen first refusal before leaving the activity.
                getBridge().getWebView().evaluateJavascript(
                    "!window.dispatchEvent(new Event('pocket-vault-back', {cancelable: true}))",
                    handled -> {
                        if ("true".equals(handled) || isFinishing() || isDestroyed()) return;
                        if (getBridge().getWebView().canGoBack()) {
                            getBridge().getWebView().goBack();
                            return;
                        }
                        setEnabled(false);
                        try {
                            getOnBackPressedDispatcher().onBackPressed();
                        } finally {
                            setEnabled(true);
                        }
                    }
                );
            }
        });
    }
}
