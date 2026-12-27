package com.pocketfolio.app;

import static org.junit.Assert.*;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.test.core.app.ApplicationProvider;
import com.getcapacitor.PluginCall;
import java.io.File;
import java.nio.file.Files;
import org.junit.Before;
import org.junit.Test;

public class DeviceTransferTest {
    private final Context app = ApplicationProvider.getApplicationContext();
    private Intent launched;
    private final DeviceBackupPlugin backup = new DeviceBackupPlugin() {
        @Override public Context getContext() { return app; }
        @Override public void execute(Runnable task) { task.run(); }
        @Override
        void openChooser(Intent chooser) {
            if (launched != null) throw new ActivityNotFoundException();
            launched = chooser;
        }

        @Override
        public void startActivityForResult(PluginCall call, Intent intent, String callback) {
            assertEquals("saveDocument", callback);
            launched = intent;
        }
    };

    @Before
    public void setup() {
        backup.load();
    }

    private TestCall transfer(String destination) {
        TestCall chunk = new TestCall().with("data", "AQID").with("offset", 0);
        backup.append(chunk);
        assertNotNull(chunk.result);
        TestCall call = new TestCall().with("size", 3).with("destination", destination);
        backup.deliver(call);
        assertNull(call.error);
        return call;
    }

    private File staged(TestCall call) {
        return new File(new File(app.getCacheDir(), "encrypted-backups"), call.getString("backupName"));
    }

    @Test
    public void rejectsInvalidChunksAndPathsBeforeOpeningPicker() {
        TestCall chunk = new TestCall().with("offset", 9);
        backup.append(chunk);
        assertEquals("Could not prepare backup", chunk.error);
        TestCall empty = new TestCall().with("destination", "save");
        backup.deliver(empty);
        assertEquals("Incomplete backup", empty.error);
        TestCall path = new TestCall().with("backupName", "../pocket-vault-1.pfolio");
        backup.saveDocument(path, new ActivityResult(Activity.RESULT_OK, null));
        assertEquals("Backup unavailable", path.error);
        assertNull(launched);
    }

    @Test
    public void saveCopiesAllBytesAndCleansTemporaryFile() throws Exception {
        File output = File.createTempFile("test", ".pfolio", app.getCacheDir());
        try {
            TestCall call = transfer("save");
            assertEquals(Intent.ACTION_CREATE_DOCUMENT, launched.getAction());
            assertEquals(call.getString("backupName"), launched.getStringExtra(Intent.EXTRA_TITLE));
            assertNull(call.result);
            Intent target = new Intent().setData(Uri.fromFile(output));
            backup.saveDocument(call, new ActivityResult(Activity.RESULT_OK, target));
            assertEquals("saved", call.result.getString("result"));
            assertArrayEquals(new byte[]{1, 2, 3}, Files.readAllBytes(output.toPath()));
            assertFalse(staged(call).exists());
        } finally {
            output.delete();
        }
    }

    @Test
    public void cancellationAndWriteFailureBothDiscardStagedFile() {
        TestCall cancel = transfer("save");
        backup.saveDocument(cancel, new ActivityResult(Activity.RESULT_CANCELED, null));
        assertEquals("cancelled", cancel.result.getString("result"));
        assertFalse(staged(cancel).exists());

        TestCall fail = transfer("save");
        Intent invalid = new Intent().setData(Uri.fromFile(app.getCacheDir()));
        backup.saveDocument(fail, new ActivityResult(Activity.RESULT_OK, invalid));
        assertEquals("Could not save backup", fail.error);
        assertFalse(staged(fail).exists());
    }

    @Test
    public void shareGrantsOnlyReadAccessAndDoesNotClaimSaved() {
        TestCall call = transfer("share");
        assertEquals("chooser", call.result.getString("result"));
        assertEquals(Intent.ACTION_CHOOSER, launched.getAction());
        Intent send = launched.getParcelableExtra(Intent.EXTRA_INTENT);
        assertEquals(Intent.ACTION_SEND, send.getAction());
        assertEquals(Intent.FLAG_GRANT_READ_URI_PERMISSION, send.getFlags());
        assertEquals("content", send.getClipData().getItemAt(0).getUri().getScheme());
    }

    @Test
    public void failedChooserDiscardsOnlyThePendingBackup() {
        launched = new Intent();
        File directory = new File(app.getCacheDir(), "encrypted-backups");
        backup.append(new TestCall().with("data", "AQID").with("offset", 0));
        int count = directory.list().length;
        TestCall call = new TestCall().with("size", 3).with("destination", "share");
        backup.deliver(call);
        assertEquals("Could not open file destination", call.error);
        assertEquals(count - 1, directory.list().length);
    }

    @Test
    public void calendarDraftHandlesUnavailableDevice() {
        DeviceCalendarPlugin calendar = new DeviceCalendarPlugin() {
            @Override void launch(Intent intent) {
                if (launched != null) throw new ActivityNotFoundException();
                launched = intent;
            }
        };
        TestCall first = event();
        calendar.open(first);
        assertNotNull(first.result);
        assertEquals(Intent.ACTION_INSERT, launched.getAction());
        TestCall second = event();
        calendar.open(second);
        assertEquals("Calendar unavailable", second.error);
    }

    private TestCall event() {
        return new TestCall().with("startsAt", 1700000000000L).with("endsAt", 1700003600000L);
    }
}
