package com.pocketfolio.app;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@CapacitorPlugin(name = "VaultSpeech", permissions = {
    @Permission(alias = "mic", strings = {Manifest.permission.RECORD_AUDIO})
})
public class VaultSpeechPlugin extends Plugin {
    static final List<String> LANGUAGES = Arrays.asList("en-IN", "hi-IN", "es-ES", "fr-FR", "ur-PK", "ar-SA");

    // Only the main thread owns the pending call and recognizer.
    private PluginCall pending;
    private SpeechRecognizer recognizer;

    @PluginMethod
    public void listen(PluginCall call) {
        getActivity().runOnUiThread(() -> begin(call));
    }

    boolean available() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
            && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
    }

    boolean permitted() {
        return getPermissionState("mic") == PermissionState.GRANTED;
    }

    void begin(PluginCall call) {
        String language = call.getString("language");
        if (pending != null || !LANGUAGES.contains(language) || !available()) {
            call.reject("Local recognition unavailable", "unavailable");
            return;
        }
        pending = call;
        if (permitted()) afterPermission(call);
        else requestPermissionForAlias("mic", call, "afterPermission");
    }

    @PermissionCallback
    void afterPermission(PluginCall call) {
        if (pending != call) return;
        if (!permitted()) {
            finish(call, null, "denied");
            return;
        }
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language"))
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            start(intent, new Listener(call));
        } catch (RuntimeException unavailable) {
            finish(call, null, "unavailable");
        }
    }

    @android.annotation.TargetApi(Build.VERSION_CODES.S)
    void start(Intent intent, RecognitionListener listener) {
        // EXTRA_PREFER_OFFLINE alone can be ignored by a network recognizer.
        recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
        recognizer.setRecognitionListener(listener);
        recognizer.startListening(intent);
    }

    private void finish(PluginCall call, String text, String code) {
        if (call == null || pending != call) return;
        pending = null;
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        if (text == null || text.trim().isEmpty()) {
            call.reject("No local transcript", code);
            return;
        }
        JSObject result = new JSObject();
        result.put("text", text);
        call.resolve(result);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            stop();
            call.resolve();
        });
    }

    private void stop() { finish(pending, null, "cancelled"); }
    @Override protected void handleOnStop() { stop(); }
    @Override protected void handleOnDestroy() { stop(); }

    private final class Listener implements RecognitionListener {
        private final PluginCall call;
        Listener(PluginCall call) { this.call = call; }

        @Override public void onResults(Bundle results) {
            ArrayList<String> alternatives = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            finish(call, alternatives == null || alternatives.isEmpty() ? null : alternatives.get(0), "retry");
        }
        @Override public void onError(int error) {
            String code = switch (error) {
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "denied";
                case SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "retry";
                default -> "unavailable";
            };
            finish(call, null, code);
        }
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rms) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onPartialResults(Bundle results) {}
        @Override public void onEvent(int event, Bundle params) {}
    }
}
