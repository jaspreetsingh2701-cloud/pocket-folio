package com.pocketfolio.app;

import static org.junit.Assert.*;

import java.io.File;
import java.nio.file.Files;
import java.util.Base64;
import java.util.Random;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class BackupStagingTest {
    @Rule public TemporaryFolder cache = new TemporaryFolder();
    private BackupStaging staging;

    @Before
    public void setUp() {
        staging = new BackupStaging(cache.getRoot());
    }

    @Test
    public void reassemblesBinaryChunksAcrossTheBridgeBoundary() throws Exception {
        byte[] block = new byte[256 * 1024];
        new Random(42).nextBytes(block);
        staging.append(0, Base64.getEncoder().encodeToString(block));
        staging.append(block.length, "AP8=");
        File backup = staging.take(block.length + 2, "save");
        byte[] expected = java.util.Arrays.copyOf(block, block.length + 2);
        expected[block.length + 1] = (byte) 255;
        assertArrayEquals(expected, Files.readAllBytes(backup.toPath()));
        assertThrows(IllegalArgumentException.class, () -> staging.take(expected.length, "save"));
    }

    @Test
    public void rejectsMissingFirstChunk() {
        assertThrows(IllegalArgumentException.class, () -> staging.append(1, "YQ=="));
        assertThrows(IllegalArgumentException.class, () -> staging.take(0, "share"));
    }

    @Test
    public void gapsAndRepeatedChunksInvalidateTheTransfer() throws Exception {
        for (int offset : new int[] {-1, 1, 3}) {
            staging.append(0, "YWI=");
            assertThrows(IllegalArgumentException.class, () -> staging.append(offset, "Yw=="));
            assertThrows(IllegalArgumentException.class, () -> staging.take(2, "save"));
        }
    }

    @Test
    public void malformedChunkCannotLeaveAPartialBackupAvailable() throws Exception {
        for (String data : new String[] {null, "", "%%%", "a"}) {
            staging.append(0, "YQ==");
            assertThrows(IllegalArgumentException.class, () -> staging.append(1, data));
            assertThrows(IllegalArgumentException.class, () -> staging.take(1, "share"));
        }
    }

    @Test
    public void requiresTheCompleteFileSize() throws Exception {
        for (int size : new int[] {-1, 0, 1, 3}) {
            staging.append(0, "YWI=");
            assertThrows(IllegalArgumentException.class, () -> staging.take(size, "save"));
        }
    }

    @Test
    public void unknownDestinationNeverDefaultsToSharing() throws Exception {
        for (String destination : new String[] {null, "", "send"}) {
            staging.append(0, "YQ==");
            assertThrows(IllegalArgumentException.class, () -> staging.take(1, destination));
            assertThrows(IllegalArgumentException.class, () -> staging.take(1, "share"));
        }
    }

    @Test
    public void retryReplacesOnlyTheUnfinishedFile() throws Exception {
        staging.append(0, "YQ==");
        File handedOff = staging.take(1, "share");
        staging.append(0, "YWI=");
        staging.append(0, "Yw==");
        File retried = staging.take(1, "save");
        assertNotEquals(handedOff, retried);
        assertEquals("a", Files.readString(handedOff.toPath()));
        assertEquals("c", Files.readString(retried.toPath()));
        assertEquals(2, retried.getParentFile().list().length);
    }

    @Test
    public void laterTransferPrunesOnlyExpiredStagingFiles() throws Exception {
        staging.append(0, "YQ==");
        File old = staging.take(1, "share");
        assertTrue(old.setLastModified(1000));
        File outside = cache.newFile("unrelated");
        assertTrue(outside.setLastModified(1000));
        staging.append(0, "Yg==");
        assertFalse(old.exists());
        assertTrue(outside.exists());
    }
}
