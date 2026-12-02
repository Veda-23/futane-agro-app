package com.futaneagro.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.File;
import java.nio.file.Files;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;

/**
 * Scheduled Nightly PostgreSQL Backup & Retention Daemon for Futane Agro ERP.
 * Runs daily at 23:30 IST, executes pg_dump with PGPASSWORD env isolation,
 * and prunes backups older than {@code erp.backup.retention-days}.
 */
@Service
public class ScheduledBackupService {

    private static final Logger log = LoggerFactory.getLogger(ScheduledBackupService.class);

    @Value("${spring.datasource.username:}")
    private String dbUser;

    @Value("${spring.datasource.password:}")
    private String dbPass;

    @Value("${DB_HOST:localhost}")
    private String dbHost;

    @Value("${DB_PORT:5432}")
    private String dbPort;

    @Value("${DB_NAME:futane_erp_prod}")
    private String dbName;

    @Value("${erp.backup.dir:backups}")
    private String backupDir;

    @Value("${erp.backup.retention-days:30}")
    private int retentionDays;

    @Scheduled(cron = "0 30 23 * * ?")
    public void runNightlyDatabaseBackup() {
        log.info("Executing scheduled nightly pg_dump backup for database '{}'...", dbName);
        try {
            File dir = new File(backupDir);
            if (!dir.exists() && !dir.mkdirs()) {
                log.error("Could not create backup directory: {}", dir.getAbsolutePath());
                return;
            }

            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
            String fileName = dbName + "_backup_" + timestamp + ".sql";
            File backupFile = new File(dir, fileName);

            ProcessBuilder pb = new ProcessBuilder(
                "pg_dump",
                "-h", dbHost,
                "-p", dbPort,
                "-U", dbUser,
                "-d", dbName,
                "-f", backupFile.getAbsolutePath(),
                "--no-owner",
                "--no-acl"
            );
            if (dbPass != null && !dbPass.isEmpty()) {
                pb.environment().put("PGPASSWORD", dbPass);
            }
            pb.redirectErrorStream(true);
            Process process = pb.start();
            int exitCode = process.waitFor();

            if (exitCode == 0) {
                log.info("Nightly pg_dump completed successfully: {} ({} bytes)", backupFile.getName(), backupFile.length());
                pruneOldBackups(dir);
            } else {
                log.error("Nightly pg_dump failed with exit code {}", exitCode);
            }
        } catch (Exception ex) {
            log.error("Nightly database backup failed: {}", ex.getMessage(), ex);
        }
    }

    public int pruneOldBackups(File dir) {
        if (retentionDays <= 0 || dir == null || !dir.isDirectory()) return 0;
        Instant cutoff = Instant.now().minus(retentionDays, ChronoUnit.DAYS);
        File[] files = dir.listFiles((d, name) -> name.endsWith(".sql") || name.endsWith(".sql.gz"));
        if (files == null) return 0;
        int deleted = 0;
        for (File f : files) {
            try {
                if (Files.getLastModifiedTime(f.toPath()).toInstant().isBefore(cutoff)) {
                    if (f.delete()) {
                        deleted++;
                        log.info("Pruned expired backup (> {} days): {}", retentionDays, f.getName());
                    }
                }
            } catch (Exception ignored) {}
        }
        return deleted;
    }
}
