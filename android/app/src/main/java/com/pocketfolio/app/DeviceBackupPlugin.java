package com.pocketfolio.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "DeviceBackup")
public class DeviceBackupPlugin extends Plugin {
    private static final String MIME_TYPE = "application/octet-stream";
    private File pending;

    // A new file per handoff keeps a previous recipient's URI scoped to that backup.
    private File createBackup() throws IOException {
        File directory = new File(getContext().getCacheDir(), "encrypted-backups");
        Files.createDirectories(directory.toPath());
        File[] stale = directory.listFiles();
        long cutoff = System.currentTimeMillis() - TimeUnit.DAYS.toMillis(1);
        if (stale != null) {
            for (File file : stale) {
                if (file.lastModified() < cutoff) file.delete();
            }
        }
        return File.createTempFile("pocket-vault-", ".pfolio", directory);
    }

    @PluginMethod
    public void append(PluginCall call) {
        int offset = call.getInt("offset", -1);
        String data = call.getString("data");
        try {
            if (offset == 0) {
                if (pending != null) pending.delete();
                pending = createBackup();
            }
            if (pending == null || pending.length() != offset || data == null) {
                call.reject("Incomplete backup");
                return;
            }
            try (FileOutputStream output = new FileOutputStream(pending, true)) {
                output.write(Base64.decode(data, Base64.NO_WRAP));
            }
            call.resolve();
        } catch (IOException | RuntimeException error) {
            call.reject("Could not prepare backup", error);
        }
    }

    @PluginMethod
    public void deliver(PluginCall call) {
        File file = pending;
        if (file == null || file.length() != call.getInt("size", -1) || file.length() == 0) {
            call.reject("Incomplete backup");
            return;
        }
        pending = null;
        try {
            if ("save".equals(call.getString("destination"))) {
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(MIME_TYPE)
                    .putExtra(Intent.EXTRA_TITLE, file.getName());
                call.getData().put("backupName", file.getName());
                startActivityForResult(call, save, "saveDocument");
                return;
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent share = new Intent(Intent.ACTION_SEND)
                .setType(MIME_TYPE)
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            share.setClipData(ClipData.newRawUri("Pocket Vault", uri));
            getActivity().startActivity(Intent.createChooser(share, "Share encrypted backup"));
            // Opening the chooser does not mean that the user completed a backup.
            finish(call, "chooser");
        } catch (RuntimeException error) {
            file.delete();
            call.reject("Could not open file destination", error);
        }
    }

    @ActivityCallback
    private void saveDocument(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String name = call.getString("backupName");
        if (name == null || !name.matches("pocket-vault-[0-9]+\\.pfolio")) {
            call.reject("Backup unavailable");
            return;
        }
        File file = new File(new File(getContext().getCacheDir(), "encrypted-backups"), name);
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            file.delete();
            finish(call, "cancelled");
            return;
        }
        execute(() -> {
            try {
                try (OutputStream output = getContext().getContentResolver().openOutputStream(data.getData(), "wt")) {
                    if (output == null) throw new IOException("No output stream");
                    Files.copy(file.toPath(), output);
                }
                finish(call, "saved");
            } catch (IOException | RuntimeException error) {
                call.reject("Could not save backup", error);
            } finally {
                file.delete();
            }
        });
    }

    private void finish(PluginCall call, String status) {
        JSObject result = new JSObject();
        result.put("result", status);
        call.resolve(result);
    }
}
