package com.pocketfolio.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;

/** Record terminal plugin responses without attaching a WebView. */
final class TestCall extends PluginCall {
    JSObject result;
    String error;
    String code;

    TestCall() {
        super(null, "test", "test", "test", new JSObject());
    }

    TestCall with(String key, Object value) {
        getData().put(key, value);
        return this;
    }

    @Override public void resolve() { resolve(new JSObject()); }
    @Override public void resolve(JSObject response) { result = response; }

    @Override
    public void reject(String message, String reason, Exception exception, JSObject data) {
        error = message;
        code = reason;
    }
}
