package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.test.core.app.ActivityScenario;
import com.getcapacitor.PluginCall;
import java.util.ArrayList;
import java.util.Collections;
import org.junit.Test;

public class VaultSpeechTest {
    private static class Harness extends VaultSpeechPlugin {
        RecognitionListener listener;
        Intent intent;
        boolean installed = true;
        boolean granted = true;

        @Override boolean available() { return installed; }
        @Override boolean permitted() { return granted; }
        @Override void start(Intent request, RecognitionListener callback) {
            intent = request;
            listener = callback;
        }
    }

    private TestCall request() { return new TestCall().with("language", "hi-IN"); }

    @Test public void registeredBridgeReportsDeviceSupportWithoutPrompting() {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            app.onActivity(activity -> {
                VaultSpeechPlugin plugin = (VaultSpeechPlugin) activity.getBridge()
                    .getPlugin("VaultSpeech").getInstance();
                boolean supported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && SpeechRecognizer.isOnDeviceRecognitionAvailable(activity);
                assertEquals(supported, plugin.available());
                assertEquals(activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED, plugin.permitted());

                TestCall invalid = request().with("language", "unsupported");
                plugin.listen(invalid);
                assertEquals("unavailable", invalid.code);
                TestCall cancel = new TestCall();
                plugin.cancel(cancel);
                assertNotNull(cancel.result);
            });
        }
    }

    @Test public void cancellationBeforePermissionCompletesCannotStartMicrophone() {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            app.onActivity(activity -> {
                Harness plugin = new Harness() {
                    @Override public MainActivity getActivity() { return activity; }

                    @Override protected void requestPermissionForAlias(
                        String alias, PluginCall call, String callback
                    ) {
                        assertEquals("mic", alias);
                        assertEquals("afterPermission", callback);
                    }
                };
                plugin.granted = false;
                TestCall pending = request();
                plugin.listen(pending);
                assertNull(plugin.listener);
                TestCall cancel = new TestCall();
                plugin.cancel(cancel);
                assertNotNull(cancel.result);
                assertEquals("cancelled", pending.code);

                TestCall next = request();
                plugin.listen(next);
                plugin.granted = true;
                plugin.afterPermission(pending);
                assertNull(plugin.listener);
                plugin.granted = false;
                plugin.afterPermission(next);
                assertEquals("denied", next.code);
                assertNull(plugin.listener);

                plugin.granted = true;
                TestCall listening = request();
                plugin.listen(listening);
                assertNotNull(plugin.listener);
                plugin.cancel(new TestCall());
                assertEquals("cancelled", listening.code);
            });
        }
    }

    @Test public void serviceFailureReleasesPendingCallAndAllowsRetry() {
        Harness plugin = new Harness() {
            boolean first = true;

            @Override void start(Intent intent, RecognitionListener listener) {
                if (first) {
                    first = false;
                    throw new IllegalStateException("Speech service disconnected");
                }
                super.start(intent, listener);
            }
        };
        TestCall failed = request();
        plugin.begin(failed);
        assertEquals("unavailable", failed.code);
        TestCall retry = request();
        plugin.begin(retry);
        assertNotNull(plugin.listener);
        plugin.listener.onError(SpeechRecognizer.ERROR_SPEECH_TIMEOUT);
        assertEquals("retry", retry.code);
        assertNull(failed.result);
    }

    @Test public void intermediateAudioAndMetadataNeverResolveTheCall() {
        Harness plugin = new Harness();
        TestCall session = request();
        plugin.begin(session);
        RecognitionListener listener = plugin.listener;
        listener.onReadyForSpeech(new Bundle());
        listener.onBeginningOfSpeech();
        listener.onRmsChanged(4.0f);
        listener.onBufferReceived(new byte[]{1, 2});
        listener.onEvent(0, new Bundle());
        listener.onPartialResults(new Bundle());
        listener.onEndOfSpeech();
        assertNull(session.result);
        assertNull(session.error);
        plugin.handleOnDestroy();
        listener.onResults(new Bundle());
        assertEquals("cancelled", session.code);
        assertNull(session.result);
    }

    @Test public void onlyFinalResultOfCurrentSessionIsReturned() {
        Harness plugin = new Harness();
        TestCall first = request();
        plugin.begin(first);
        assertEquals("hi-IN", plugin.intent.getStringExtra(RecognizerIntent.EXTRA_LANGUAGE));
        RecognitionListener old = plugin.listener;
        TestCall duplicate = request();
        plugin.begin(duplicate);
        assertEquals("unavailable", duplicate.code);
        plugin.handleOnStop();
        assertEquals("cancelled", first.code);
        TestCall second = request().with("language", "en-IN");
        plugin.begin(second);
        Bundle results = new Bundle();
        results.putStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION,
            new ArrayList<>(Collections.singletonList("find my passport")));
        old.onResults(results);
        plugin.listener.onPartialResults(results);
        assertNull(first.result);
        assertNull(second.result);
        plugin.listener.onResults(results);
        assertEquals("find my passport", second.result.getString("text"));
    }

    @Test public void errorsReleaseTheRecognizerWithoutNetworkFallback() {
        Harness plugin = new Harness();
        TestCall unsupported = new TestCall();
        plugin.begin(unsupported);
        assertEquals("unavailable", unsupported.code);
        plugin.installed = false;
        TestCall missing = request();
        plugin.begin(missing);
        assertEquals("unavailable", missing.code);
        assertNull(plugin.listener);
        plugin.installed = true;
        TestCall denied = request();
        plugin.begin(denied);
        plugin.listener.onError(SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS);
        assertEquals("denied", denied.code);
        TestCall empty = request();
        plugin.begin(empty);
        plugin.listener.onResults(new Bundle());
        assertEquals("retry", empty.code);
        TestCall timeout = request();
        plugin.begin(timeout);
        plugin.listener.onError(SpeechRecognizer.ERROR_NO_MATCH);
        assertEquals("retry", timeout.code);
        TestCall failed = request();
        plugin.begin(failed);
        plugin.listener.onError(SpeechRecognizer.ERROR_SERVER);
        assertEquals("unavailable", failed.code);
        plugin.handleOnDestroy();
    }
}
