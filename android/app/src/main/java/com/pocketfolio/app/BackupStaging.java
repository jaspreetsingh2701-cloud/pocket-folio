package com.pocketfolio.app;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

/** One ordered transfer at a time. Completed files belong to the picker or chooser. */
final class BackupStaging {
    private final File directory;
    private File pending;

    BackupStaging(File cache) {
        directory = new File(cache, "encrypted-backups");
    }

    private File createFile() throws IOException {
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

    synchronized void append(int offset, String data) throws IOException {
        if (offset == 0) {
            discard();
            pending = createFile();
        }
        try {
            if (pending == null || pending.length() != offset || data == null || data.isEmpty()) {
                throw new IllegalArgumentException("Incomplete backup");
            }
            byte[] bytes = Base64.getDecoder().decode(data);
            try (FileOutputStream output = new FileOutputStream(pending, true)) {
                output.write(bytes);
            }
        } catch (IOException | RuntimeException error) {
            discard();
            throw error;
        }
    }

    synchronized File take(int size, String destination) {
        if (!"save".equals(destination) && !"share".equals(destination)) {
            discard();
            throw new IllegalArgumentException("Unknown backup destination");
        }
        if (pending == null || size <= 0 || pending.length() != size) {
            discard();
            throw new IllegalArgumentException("Incomplete backup");
        }
        File file = pending;
        pending = null;
        return file;
    }

    private void discard() {
        if (pending != null) pending.delete();
        pending = null;
    }
}
