package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.print.PrintDocumentAdapter;
import androidx.appcompat.app.AppCompatActivity;
import androidx.test.core.app.ActivityScenario;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.Test;

public class VaultPrintTest {
    private static class Preview extends VaultPrintPlugin {
        final CompletableFuture<PrintDocumentAdapter> result = new CompletableFuture<>();
        final MainActivity activity;

        Preview(MainActivity activity) {
            this.activity = activity;
        }

        @Override public AppCompatActivity getActivity() {
            return activity;
        }

        @Override void submit(PrintDocumentAdapter document) {
            result.complete(document);
        }
    }

    @Test public void renderedPreviewReleasesWebViewAfterCancellation() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            CompletableFuture<Preview> created = new CompletableFuture<>();
            TestCall call = new TestCall().with("html", "<html><body>مثال</body></html>");
            TestCall duplicate = new TestCall().with("html", "<html>Other</html>");
            app.onActivity(activity -> {
                Preview plugin = new Preview(activity);
                created.complete(plugin);
                plugin.print(call);
                plugin.print(duplicate);
            });
            Preview plugin = created.get(5, TimeUnit.SECONDS);
            PrintDocumentAdapter document = plugin.result.get(25, TimeUnit.SECONDS);
            app.onActivity(activity -> {
                assertNotNull(call.result);
                assertNotNull(duplicate.error);
                document.onStart();
                document.onFinish();
                plugin.handleOnDestroy();
            });
        }
    }
}
