package com.pocketfolio.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintDocumentAdapter;
import android.print.PrintAttributes;
import android.print.PageRange;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PrintManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "VaultPrint")
public class VaultPrintPlugin extends Plugin {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView preview;
    private PluginCall pending;

    @PluginMethod
    public void print(PluginCall call) {
        handler.post(() -> prepare(call));
    }

    private void prepare(PluginCall call) {
        String html = call.getString("html");
        if (preview != null || html == null || html.trim().isEmpty() || getActivity().isFinishing()) {
            call.reject("Print unavailable");
            return;
        }
        pending = call;
        try {
            // Isolate the rendered selection from the live vault, network and Capacitor bridge.
            preview = new WebView(getActivity());
            WebSettings settings = preview.getSettings();
            settings.setJavaScriptEnabled(false);
            settings.setBlockNetworkLoads(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            preview.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    if (view == preview && pending == call) launchPrint();
                }
            });
            handler.postDelayed(() -> {
                if (pending == call) release();
            }, 20000);
            preview.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        } catch (RuntimeException error) {
            release();
        }
    }

    private void launchPrint() {
        try {
            WebView document = preview;
            PrintDocumentAdapter adapter = document.createPrintDocumentAdapter("Pocket Vault");
            submit(new Document(adapter, () -> {
                if (document == preview) release();
            }));
            pending.resolve();
            pending = null;
        } catch (RuntimeException error) {
            release();
        }
    }

    void submit(PrintDocumentAdapter document) {
        PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
        if (manager == null || manager.print("Pocket Vault", document, null) == null) {
            throw new IllegalStateException("Print service unavailable");
        }
    }

    // Keep the isolated WebView alive until the print service finishes or cancels.
    private static final class Document extends PrintDocumentAdapter {
        private final PrintDocumentAdapter adapter;
        private final Runnable release;

        Document(PrintDocumentAdapter adapter, Runnable release) {
            this.adapter = adapter;
            this.release = release;
        }

        @Override
        public void onStart() {
            adapter.onStart();
        }

        @Override
        public void onLayout(PrintAttributes oldAttributes, PrintAttributes newAttributes,
                             CancellationSignal signal, LayoutResultCallback callback, Bundle extras) {
            adapter.onLayout(oldAttributes, newAttributes, signal, callback, extras);
        }

        @Override
        public void onWrite(PageRange[] pages, ParcelFileDescriptor file, CancellationSignal signal,
                            WriteResultCallback callback) {
            adapter.onWrite(pages, file, signal, callback);
        }

        @Override
        public void onFinish() {
            try {
                adapter.onFinish();
            } finally {
                release.run();
            }
        }
    }

    private void release() {
        handler.removeCallbacksAndMessages(null);
        if (pending != null) pending.reject("Print unavailable");
        pending = null;
        if (preview != null) preview.destroy();
        preview = null;
    }

    @Override
    protected void handleOnDestroy() {
        handler.post(this::release);
    }
}
