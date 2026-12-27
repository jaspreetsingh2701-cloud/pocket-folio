package com.pocketfolio.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;

import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;

@CapacitorPlugin(name = "DeviceBackup")
public class DeviceBackupPlugin extends Plugin {
    private static final String MIME_TYPE = "application/octet-stream";
    private BackupStaging staging;

    @Override
    public void load() {
        staging = new BackupStaging(getContext().getCacheDir());
    }

    @PluginMethod
    public void append(PluginCall call) {
        try {
            staging.append(call.getInt("offset", -1), call.getString("data"));
            call.resolve();
        } catch (IOException | RuntimeException error) {
            call.reject("Could not prepare backup", error);
        }
    }

    @PluginMethod
    public void deliver(PluginCall call) {
        String destination = call.getString("destination");
        File file;
        try {
            file = staging.take(call.getInt("size", -1), destination);
        } catch (IllegalArgumentException error) {
            call.reject(error.getMessage());
            return;
        }
        try {
            if ("save".equals(destination)) {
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
            openChooser(Intent.createChooser(share, "Share encrypted backup"));
            // Opening the chooser does not mean that the user completed a backup.
            finish(call, "chooser");
        } catch (RuntimeException error) {
            file.delete();
            call.reject("Could not open file destination", error);
        }
    }

    void openChooser(Intent chooser) {
        getActivity().startActivity(chooser);
    }

    @ActivityCallback
    void saveDocument(PluginCall call, ActivityResult result) {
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
