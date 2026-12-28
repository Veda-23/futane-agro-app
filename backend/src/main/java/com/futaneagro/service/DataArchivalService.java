package com.futaneagro.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/**
 * Automated retention and archival helper for high-growth operational tables
 * (e.g., outbox_events and old non-financial telemetry).
 * Never touches financial invoices, GST, or ledger tables (8-year statutory retention).
 */
@Service
public class DataArchivalService {

    private static final Logger logger = LoggerFactory.getLogger(DataArchivalService.class);

    @Value("${app.archival.enabled:false}")
    private boolean archivalEnabled;

    @Value("${app.archival.retention-days:90}")
    private int retentionDays;

    @Value("${app.archival.dir:backups/archives}")
    private String archiveDir;

    @Autowired(required = false)
    private JdbcTemplate jdbcTemplate;

    @Scheduled(cron = "0 30 3 * * SUN")
    public void archiveOldOperationalEvents() {
        if (!archivalEnabled || jdbcTemplate == null) {
            return;
        }
        try {
            LocalDateTime cutoff = LocalDateTime.now().minusDays(Math.max(30, retentionDays));
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                    "SELECT id, aggregate_type, event_type, created_at FROM outbox_events WHERE status = 'SENT' AND created_at < ? LIMIT 500",
                    cutoff);
            if (rows.isEmpty()) {
                return;
            }
            Path dir = Paths.get(archiveDir);
            Files.createDirectories(dir);
            String filename = "outbox_archive_" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".csv";
            StringBuilder csv = new StringBuilder("id,aggregate_type,event_type,created_at\n");
            for (Map<String, Object> r : rows) {
                csv.append(r.get("id")).append(',')
                   .append(r.get("aggregate_type")).append(',')
                   .append(r.get("event_type")).append(',')
                   .append(r.get("created_at")).append('\n');
            }
            Files.writeString(dir.resolve(filename), csv.toString(), StandardCharsets.UTF_8);
            int deleted = jdbcTemplate.update(
                    "DELETE FROM outbox_events WHERE status = 'SENT' AND created_at < ?",
                    cutoff);
            logger.info("Archived and pruned {} sent outbox_events older than {} days to {}", deleted, retentionDays, filename);
        } catch (Exception e) {
            logger.debug("Operational archival skipped: {}", e.getMessage());
        }
    }
}
