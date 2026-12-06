package com.futaneagro.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.CipherOutputStream;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Nightly PostgreSQL Custom-Format Backup, Uploads/Branding Bundler, External-Key AES-256-GCM Encryptor,
 * Secondary-Media Copier, GFS Retention (7 daily / 4 weekly / 12 monthly), and Integrity Verifier.
 */
@Service
public class ScheduledBackupService {

    private static final Logger log = LoggerFactory.getLogger(ScheduledBackupService.class);
    private static final String GCM_ALGO = "AES/GCM/NoPadding";

    @Value("${spring.datasource.url:jdbc:postgresql://localhost:5432/futane_erp_uat}")
    private String datasourceUrl;

    @Value("${spring.datasource.username:futane_app_user}")
    private String dbUser;

    @Value("${spring.datasource.password:}")
    private String dbPass;

    @Value("${erp.backup.dir:backups}")
    private String backupDir;

    @Value("${erp.backup.secondary-dir:}")
    private String secondaryBackupDir;

    @Value("${erp.backup.uploads-dir:uploads}")
    private String uploadsDir;

    @Value("${erp.backup.encryption-key:${ERP_BACKUP_KEY:}}")
    private String externalEncryptionKey;

    @Value("${erp.pg.bin-dir:}")
    private String pgBinDir;

    private final NotificationBroadcastService broadcastService;

    public ScheduledBackupService(NotificationBroadcastService broadcastService) {
        this.broadcastService = broadcastService;
    }

    public record DbTarget(String host, String port, String dbName) {}

    /** Parses host, port, and database name from {@code spring.datasource.url}. */
    public DbTarget parseDbTarget() {
        String clean = datasourceUrl.replace("jdbc:postgresql://", "");
        String[] hostAndDb = clean.split("/", 2);
        String[] hp = hostAndDb[0].split(":", 2);
        String host = hp[0].isBlank() ? "localhost" : hp[0];
        String port = hp.length > 1 && !hp[1].isBlank() ? hp[1] : "5432";
        String dbName = hostAndDb.length > 1 ? hostAndDb[1].split("\\?", 2)[0] : "futane_erp_uat";
        return new DbTarget(host, port, dbName);
    }

    private String resolvePgTool(String toolName) {
        if (pgBinDir != null && !pgBinDir.isBlank()) {
            File f = new File(pgBinDir, toolName + (System.getProperty("os.name").toLowerCase().contains("win") ? ".exe" : ""));
            if (f.exists()) return f.getAbsolutePath();
        }
        return toolName;
    }

    @Scheduled(cron = "0 30 23 * * ?", zone = "Asia/Kolkata")
    public void runNightlyDatabaseBackup() {
        createFullBackupBundle();
    }

    /** Hourly health check alerting if latest backup is >26h old or shrank >50% vs previous. */
    @Scheduled(cron = "0 0 * * * ?", zone = "Asia/Kolkata")
    public void verifyBackupFreshnessAndSize() {
        File dir = new File(backupDir);
        if (!dir.exists() || !dir.isDirectory()) return;
        File[] dumps = dir.listFiles((d, n) -> n.endsWith(".dump") || n.endsWith(".zip.enc") || n.endsWith(".zip") || n.endsWith(".sql"));
        if (dumps == null || dumps.length == 0) {
            alertOps("BACKUP_MISSING", "No backup files found in " + dir.getAbsolutePath());
            return;
        }
        Arrays.sort(dumps, Comparator.comparingLong(File::lastModified).reversed());
        File latest = dumps[0];
        long ageHours = Duration.between(Instant.ofEpochMilli(latest.lastModified()), Instant.now()).toHours();
        if (ageHours > 26) {
            alertOps("BACKUP_STALE", "Latest backup " + latest.getName() + " is " + ageHours + " hours old (>26h threshold).");
        }
        if (dumps.length > 1) {
            File prev = dumps[1];
            if (prev.length() > 0 && latest.length() < (prev.length() * 0.5)) {
                alertOps("BACKUP_SIZE_DROP", "Latest backup " + latest.getName() + " (" + latest.length() + " B) is <50% of previous (" + prev.length() + " B).");
            }
        }
    }

    /**
     * Executes custom-format {@code pg_dump -Fc}, verifies with {@code pg_restore --list},
     * bundles {@code uploads/} + {@code uploads/branding/}, encrypts with external key if configured,
     * copies to secondary media, and applies GFS retention (7d / 4w / 12m).
     */
    public Map<String, Object> createFullBackupBundle() {
        Map<String, Object> result = new LinkedHashMap<>();
        try {
            DbTarget target = parseDbTarget();
            File dir = new File(backupDir);
            if (!dir.exists() && !dir.mkdirs()) {
                throw new IOException("Cannot create backup directory: " + dir.getAbsolutePath());
            }

            String timestamp = LocalDateTime.now(ZoneId.of("Asia/Kolkata"))
                    .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
            File dumpFile = new File(dir, target.dbName() + "_backup_" + timestamp + ".dump");

            ProcessBuilder dumpPb = new ProcessBuilder(
                    resolvePgTool("pg_dump"),
                    "-h", target.host(),
                    "-p", target.port(),
                    "-U", dbUser,
                    "-d", target.dbName(),
                    "-Fc",
                    "-f", dumpFile.getAbsolutePath(),
                    "--no-owner", "--no-acl"
            );
            if (dbPass != null && !dbPass.isEmpty()) {
                dumpPb.environment().put("PGPASSWORD", dbPass);
            }
            dumpPb.redirectErrorStream(true);
            int dumpExit = dumpPb.start().waitFor();
            if (dumpExit != 0 || !dumpFile.exists() || dumpFile.length() == 0) {
                throw new IllegalStateException("pg_dump -Fc failed with exit code " + dumpExit);
            }

            // Integrity check: pg_restore --list
            ProcessBuilder listPb = new ProcessBuilder(resolvePgTool("pg_restore"), "--list", dumpFile.getAbsolutePath());
            listPb.redirectErrorStream(true);
            int listExit = listPb.start().waitFor();
            if (listExit != 0) {
                throw new IllegalStateException("pg_restore --list integrity check failed with exit code " + listExit);
            }

            // Bundle dump + uploads/ (including logos/branding/KYC) into zip
            File zipFile = new File(dir, target.dbName() + "_bundle_" + timestamp + ".zip");
            try (ZipOutputStream zos = new ZipOutputStream(new FileOutputStream(zipFile))) {
                addFileToZip(zos, dumpFile, dumpFile.getName());
                File upDir = new File(uploadsDir);
                if (upDir.exists() && upDir.isDirectory()) {
                    addDirectoryToZip(zos, upDir, "uploads");
                }
            }

            File finalArtifact = zipFile;
            boolean encrypted = false;
            if (externalEncryptionKey != null && !externalEncryptionKey.isBlank()) {
                File encFile = new File(dir, zipFile.getName() + ".enc");
                encryptFileAesGcm(zipFile, encFile, externalEncryptionKey);
                zipFile.delete();
                finalArtifact = encFile;
                encrypted = true;
            } else {
                log.warn("[BACKUP] ERP_BACKUP_KEY not set — bundle stored unencrypted as {}", zipFile.getName());
            }

            // Copy to second destination (USB / Network Share / Staging bucket)
            boolean secondaryCopied = false;
            if (secondaryBackupDir != null && !secondaryBackupDir.isBlank()) {
                File secDir = new File(secondaryBackupDir);
                if (secDir.exists() || secDir.mkdirs()) {
                    Files.copy(finalArtifact.toPath(), new File(secDir, finalArtifact.getName()).toPath(), StandardCopyOption.REPLACE_EXISTING);
                    Files.copy(dumpFile.toPath(), new File(secDir, dumpFile.getName()).toPath(), StandardCopyOption.REPLACE_EXISTING);
                    secondaryCopied = true;
                }
            }

            int pruned = applyGfsRetention(dir);
            result.put("status", "success");
            result.put("dumpFile", dumpFile.getName());
            result.put("bundleFile", finalArtifact.getName());
            result.put("sizeBytes", finalArtifact.length());
            result.put("integrityVerified", true);
            result.put("encrypted", encrypted);
            result.put("secondaryCopied", secondaryCopied);
            result.put("prunedCount", pruned);
            log.info("[BACKUP] Completed {} ({} bytes, encrypted={}, secondary={})",
                    finalArtifact.getName(), finalArtifact.length(), encrypted, secondaryCopied);
        } catch (Exception ex) {
            log.error("[BACKUP] Failed: {}", ex.getMessage(), ex);
            alertOps("BACKUP_FAILED", ex.getMessage());
            result.put("status", "failed");
            result.put("error", ex.getMessage());
        }
        return result;
    }

    /** GFS Retention: keep 7 daily, 4 weekly (Sunday), 12 monthly (1st of month). */
    public int applyGfsRetention(File dir) {
        if (dir == null || !dir.isDirectory()) return 0;
        File[] files = dir.listFiles((d, n) -> n.endsWith(".dump") || n.endsWith(".zip") || n.endsWith(".zip.enc") || n.endsWith(".sql"));
        if (files == null) return 0;

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        int deleted = 0;
        for (File f : files) {
            try {
                LocalDate fileDate = Instant.ofEpochMilli(f.lastModified()).atZone(ZoneId.of("Asia/Kolkata")).toLocalDate();
                long ageDays = ChronoUnit.DAYS.between(fileDate, today);
                boolean keepDaily = ageDays <= 7;
                boolean keepWeekly = fileDate.getDayOfWeek() == DayOfWeek.SUNDAY && ageDays <= 28;
                boolean keepMonthly = fileDate.getDayOfMonth() == 1 && ageDays <= 365;
                if (!keepDaily && !keepWeekly && !keepMonthly) {
                    if (f.delete()) deleted++;
                }
            } catch (Exception ignored) {}
        }
        return deleted;
    }

    private void encryptFileAesGcm(File src, File dest, String passphrase) throws Exception {
        byte[] keyBytes = MessageDigest.getInstance("SHA-256").digest(passphrase.getBytes(StandardCharsets.UTF_8));
        SecretKeySpec keySpec = new SecretKeySpec(keyBytes, "AES");
        byte[] iv = new byte[12];
        new SecureRandom().nextBytes(iv);
        Cipher cipher = Cipher.getInstance(GCM_ALGO);
        cipher.init(Cipher.ENCRYPT_MODE, keySpec, new GCMParameterSpec(128, iv));
        try (FileOutputStream fos = new FileOutputStream(dest);
             FileInputStream fis = new FileInputStream(src)) {
            fos.write(iv);
            try (CipherOutputStream cos = new CipherOutputStream(fos, cipher)) {
                fis.transferTo(cos);
            }
        }
    }

    private void addFileToZip(ZipOutputStream zos, File file, String entryName) throws IOException {
        zos.putNextEntry(new ZipEntry(entryName));
        Files.copy(file.toPath(), zos);
        zos.closeEntry();
    }

    private void addDirectoryToZip(ZipOutputStream zos, File dir, String prefix) throws IOException {
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File c : children) {
            String name = prefix + "/" + c.getName();
            if (c.isDirectory()) {
                addDirectoryToZip(zos, c, name);
            } else {
                addFileToZip(zos, c, name);
            }
        }
    }

    private void alertOps(String code, String message) {
        log.warn("[BACKUP_ALERT] {}: {}", code, message);
        try {
            if (broadcastService != null) {
                broadcastService.broadcastUpdate("SYSTEM_ALERT", code, message);
            }
        } catch (Exception ignored) {}
    }
}
