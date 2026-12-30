package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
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
