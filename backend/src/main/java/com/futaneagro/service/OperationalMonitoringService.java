package com.futaneagro.service;

import com.futaneagro.repository.FeedbackReportRepository;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.info.BuildProperties;
import org.springframework.boot.info.GitProperties;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.io.File;
import java.lang.management.ManagementFactory;
import java.lang.management.MemoryUsage;
import java.nio.file.Files;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Lightweight + Scale Operational Monitoring, Nightly Financial Reconciliation,
 * Daily 08:00 AM Health Digest (counts only), and Extended Super Admin Governance Health.
 */
@Service
public class OperationalMonitoringService {

    private static final Logger log = LoggerFactory.getLogger(OperationalMonitoringService.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final JdbcTemplate jdbcTemplate;
    private final MeterRegistry meterRegistry;
    private final EmailService emailService;
    private final SmsService smsService;
    private final FeedbackReportRepository feedbackRepo;

    @Autowired(required = false)
    private BuildProperties buildProperties;

    @Autowired(required = false)
    private GitProperties gitProperties;

    @Value("${erp.backup.dir:backups}")
    private String backupDir;

    @Value("${ALERT_EMAIL:}")
    private String alertEmail;

    @Value("${ALERT_WHATSAPP:}")
    private String alertWhatsApp;

    private final AtomicLong lastBackupEpochSec = new AtomicLong(0);
    private final AtomicReference<Double> backupSizeDropRatio = new AtomicReference<>(0.0);
    private final AtomicInteger outboxDlqCount = new AtomicInteger(0);
    private final AtomicInteger outboxQueueDepth = new AtomicInteger(0);
    private final AtomicLong outboxOldestPendingMinutes = new AtomicLong(0);
    private final AtomicInteger negativeStockCount = new AtomicInteger(0);
    private final AtomicInteger overAllocatedPaymentsCount = new AtomicInteger(0);
    private final AtomicInteger invoiceAnomalyCount = new AtomicInteger(0);
    private final AtomicInteger workingHoursInactivityAlert = new AtomicInteger(0);
    private final AtomicInteger nightlyDiscrepancyCount = new AtomicInteger(0);

    private volatile String reconciliationStatus = "NOT_RUN_YET";
    private volatile String lastReconciliationAt = null;
    private volatile String lastDigestSummary = null;
    private final List<Map<String, Object>> activeAlerts = Collections.synchronizedList(new ArrayList<>());
    private final Map<String, Long> alertCooldowns = new ConcurrentHashMap<>();

    public OperationalMonitoringService(JdbcTemplate jdbcTemplate,
                                        MeterRegistry meterRegistry,
                                        EmailService emailService,
                                        SmsService smsService,
                                        FeedbackReportRepository feedbackRepo) {
        this.jdbcTemplate = jdbcTemplate;
        this.meterRegistry = meterRegistry;
        this.emailService = emailService;
        this.smsService = smsService;
        this.feedbackRepo = feedbackRepo;
    }

    @PostConstruct
    public void registerGauges() {
        Gauge.builder("futane_backup_last_success_timestamp_seconds", lastBackupEpochSec, AtomicLong::doubleValue)
                .description("Epoch seconds of latest SQL backup file").register(meterRegistry);
        Gauge.builder("futane_backup_size_drop_ratio", backupSizeDropRatio, AtomicReference::get)
                .description("Size drop ratio between latest and previous backup").register(meterRegistry);
        Gauge.builder("futane_outbox_dlq_count", outboxDlqCount, AtomicInteger::doubleValue)
                .description("Dead-letter messages in outbox_events").register(meterRegistry);
        Gauge.builder("futane_outbox_oldest_pending_minutes", outboxOldestPendingMinutes, AtomicLong::doubleValue)
                .description("Age in minutes of oldest pending outbox event").register(meterRegistry);
        Gauge.builder("futane_negative_stock_count", negativeStockCount, AtomicInteger::doubleValue)
                .description("Inventory items with current_stock < 0").register(meterRegistry);
        Gauge.builder("futane_over_allocated_payments_count", overAllocatedPaymentsCount, AtomicInteger::doubleValue)
                .description("Sales where paid > total_amount").register(meterRegistry);
        Gauge.builder("futane_invoice_anomaly_count", invoiceAnomalyCount, AtomicInteger::doubleValue)
                .description("Duplicate invoice numbers detected").register(meterRegistry);
        Gauge.builder("futane_working_hours_inactivity_alert", workingHoursInactivityAlert, AtomicInteger::doubleValue)
                .description("1 if no invoice/sale/production activity for 3h during working hours").register(meterRegistry);
        Gauge.builder("futane_nightly_reconciliation_discrepancies", nightlyDiscrepancyCount, AtomicInteger::doubleValue)
                .description("Discrepancies detected by nightly reconciliation").register(meterRegistry);
    }

    /**
     * Lightweight 5-minute health & business invariant check (runs in both `lite` and `scale`).
     */
    @Scheduled(fixedDelay = 300000, initialDelay = 60000)
    public void runPeriodicHealthAndBusinessChecks() {
        List<Map<String, Object>> detected = new ArrayList<>();

        // 1. Backup freshness & size check
        BackupSnapshot b = inspectLatestBackup();
        if (b.lastModifiedEpochSec > 0) {
            lastBackupEpochSec.set(b.lastModifiedEpochSec);
            backupSizeDropRatio.set(b.sizeDropRatio);
            long ageHours = (Instant.now().getEpochSecond() - b.lastModifiedEpochSec) / 3600;
            if (ageHours > 26) {
                detected.add(alert("BACKUP_STALE", "S1", "Last backup is " + ageHours + "h old (>26h threshold)"));
            }
            if (b.sizeDropRatio > 0.30) {
                detected.add(alert("BACKUP_SHRUNK", "S1", "Latest backup is >30% smaller than previous backup"));
            }
        } else {
            detected.add(alert("BACKUP_MISSING", "S2", "No SQL backup file found in " + backupDir));
        }

        // 2. Outbox depth & DLQ check
        try {
            Integer pending = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM outbox_events WHERE status = 'PENDING'", Integer.class);
            Integer dlq = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM outbox_events WHERE status IN ('FAILED', 'DEAD_LETTER')", Integer.class);
            Long oldestMin = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(EXTRACT(EPOCH FROM (NOW() - MIN(created_at))) / 60, 0)::bigint FROM outbox_events WHERE status = 'PENDING'",
                    Long.class);
            outboxQueueDepth.set(pending != null ? pending : 0);
            outboxDlqCount.set(dlq != null ? dlq : 0);
            outboxOldestPendingMinutes.set(oldestMin != null ? oldestMin : 0);

            if (outboxDlqCount.get() > 0) {
                detected.add(alert("OUTBOX_DLQ", "S2", "Outbox dead-letter count = " + outboxDlqCount.get()));
            }
            if (outboxOldestPendingMinutes.get() > 10) {
                detected.add(alert("OUTBOX_STALE", "S2", "Oldest pending outbox event is " + outboxOldestPendingMinutes.get() + "m old"));
            }
        } catch (Exception ignored) {
            // outbox_events table may be absent on minimal DB
        }

        // 3. Business invariants (read-only)
        try {
            Integer negStock = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM t_inv_inventory WHERE current_stock < 0", Integer.class);
            negativeStockCount.set(negStock != null ? negStock : 0);
            if (negativeStockCount.get() > 0) {
                detected.add(alert("NEGATIVE_STOCK", "S2", negativeStockCount.get() + " inventory item(s) below zero"));
            }
        } catch (Exception ignored) {}

        try {
            Integer overPaid = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM t_sal_sales WHERE paid > total_amount", Integer.class);
            overAllocatedPaymentsCount.set(overPaid != null ? overPaid : 0);
            if (overAllocatedPaymentsCount.get() > 0) {
                detected.add(alert("OVER_ALLOCATED_PAYMENT", "S1", overAllocatedPaymentsCount.get() + " sale(s) have paid > total_amount"));
            }
        } catch (Exception ignored) {}

        try {
            Integer dupInv = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM (SELECT invoice_no FROM t_fin_invoice GROUP BY invoice_no HAVING COUNT(*) > 1) d",
                    Integer.class);
            invoiceAnomalyCount.set(dupInv != null ? dupInv : 0);
            if (invoiceAnomalyCount.get() > 0) {
                detected.add(alert("DUPLICATE_INVOICE_NO", "S1", invoiceAnomalyCount.get() + " duplicate invoice number(s) detected"));
            }
        } catch (Exception ignored) {}

        // 4. Working hours 3h inactivity check (08:00 - 20:00 IST)
        LocalTime nowIst = LocalTime.now(IST);
        if (nowIst.isAfter(LocalTime.of(11, 0)) && nowIst.isBefore(LocalTime.of(20, 0))) {
            try {
                Integer recentCount = jdbcTemplate.queryForObject(
                        "SELECT (SELECT COUNT(*) FROM t_sal_sales WHERE date = CURRENT_DATE) + " +
                        "(SELECT COUNT(*) FROM t_fin_invoice WHERE created_at >= NOW() - INTERVAL '3 hours') + " +
                        "(SELECT COUNT(*) FROM t_prd_ppd WHERE date = CURRENT_DATE)", Integer.class);
                if (recentCount != null && recentCount == 0) {
                    workingHoursInactivityAlert.set(1);
                    detected.add(alert("INACTIVITY_WORKING_HOURS", "S2", "No sales/invoice/production records in working-hours window"));
                } else {
                    workingHoursInactivityAlert.set(0);
                }
            } catch (Exception ignored) {}
        } else {
            workingHoursInactivityAlert.set(0);
        }

        // 5. Disk & Heap check
        double diskPct = getDiskUsedPercent();
        double heapPct = getHeapUsedPercent();
        if (diskPct > 80.0) detected.add(alert("HIGH_DISK", "S2", "Disk usage at " + diskPct + "% (>80%)"));
        if (heapPct > 85.0) detected.add(alert("HIGH_HEAP", "S2", "JVM heap usage at " + heapPct + "% (>85%)"));

        activeAlerts.clear();
        activeAlerts.addAll(detected);

        // Dispatch S1 alerts (rate-limited to 1 per hour per alert code)
        for (Map<String, Object> a : detected) {
            if ("S1".equals(a.get("severity"))) {
                dispatchS1Alert(String.valueOf(a.get("code")), String.valueOf(a.get("message")));
            }
        }
    }

    /**
     * Nightly Read-Only Financial Reconciliation Job (02:15 AM IST).
     */
    @Scheduled(cron = "0 15 2 * * ?", zone = "Asia/Kolkata")
    public Map<String, Object> runNightlyReconciliation() {
        int discrepancies = 0;
        List<String> notes = new ArrayList<>();
        try {
            Integer overPaid = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM t_sal_sales WHERE paid > total_amount", Integer.class);
            if (overPaid != null && overPaid > 0) {
                discrepancies += overPaid;
                notes.add("overPaidSales=" + overPaid);
            }
            Integer dupInv = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM (SELECT invoice_no FROM t_fin_invoice GROUP BY invoice_no HAVING COUNT(*) > 1) d",
                    Integer.class);
            if (dupInv != null && dupInv > 0) {
                discrepancies += dupInv;
                notes.add("duplicateInvoices=" + dupInv);
            }
            Integer remainingMismatch = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM t_sal_sales WHERE ABS((total_amount - paid) - remaining) > 0.05",
                    Integer.class);
            if (remainingMismatch != null && remainingMismatch > 0) {
                discrepancies += remainingMismatch;
                notes.add("remainingBalanceMismatch=" + remainingMismatch);
            }
        } catch (Exception e) {
            log.warn("Nightly reconciliation check error: {}", e.getMessage());
        }

        nightlyDiscrepancyCount.set(discrepancies);
        reconciliationStatus = discrepancies == 0 ? "PASS" : "MISMATCH";
        lastReconciliationAt = Instant.now().toString();

        if (discrepancies > 0) {
            dispatchS1Alert("NIGHTLY_RECONCILIATION_MISMATCH",
                    "Nightly reconciliation found " + discrepancies + " discrepancy item(s): " + String.join(", ", notes));
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("status", reconciliationStatus);
        res.put("discrepancyCount", discrepancies);
        res.put("checkedAt", lastReconciliationAt);
        res.put("notes", notes);
        return res;
    }

    /**
     * Daily 08:00 AM Health Digest (counts & status only — no personal or financial amounts).
     */
    @Scheduled(cron = "0 0 8 * * ?", zone = "Asia/Kolkata")
    public String sendDailyHealthDigest() {
        BackupSnapshot b = inspectLatestBackup();
        String backupLine = b.lastModifiedEpochSec > 0
                ? "OK (" + ((Instant.now().getEpochSecond() - b.lastModifiedEpochSec) / 3600) + "h ago, " + (b.sizeBytes / 1024) + " KB)"
                : "MISSING";

        int salesYest = safeCount("SELECT COUNT(*) FROM t_sal_sales WHERE date = CURRENT_DATE - INTERVAL '1 day'");
        int invYest = safeCount("SELECT COUNT(*) FROM t_fin_invoice WHERE created_at >= CURRENT_DATE - INTERVAL '1 day' AND created_at < CURRENT_DATE");
        int prodYest = safeCount("SELECT COUNT(*) FROM t_prd_ppd WHERE date = CURRENT_DATE - INTERVAL '1 day'");
        int openReports = safeCount("SELECT COUNT(*) FROM feedback_report WHERE status IN ('NEW', 'CONFIRMED', 'IN_PROGRESS')");

        String body = String.join("\n",
                "Futane Agro ERP — Daily 08:00 AM Health Digest (" + LocalDate.now(IST) + ")",
                "Backup Status: " + backupLine,
                "Yesterday Counts: Sales=" + salesYest + ", Invoices=" + invYest + ", ProductionLogs=" + prodYest,
                "Open Problem Reports: " + openReports,
                "Nightly Reconciliation: " + reconciliationStatus + " (discrepancies=" + nightlyDiscrepancyCount.get() + ")",
                "Active Alerts: " + activeAlerts.size()
        );
        lastDigestSummary = body;
        emailService.sendOperationalEmail(alertEmail, "[Futane ERP] Daily Health Digest", body);
        return body;
    }

    public Map<String, Object> getExtendedGovernanceHealth() {
        long startDb = System.currentTimeMillis();
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        } catch (Exception ignored) {}
        long dbLatencyMs = Math.max(1L, System.currentTimeMillis() - startDb);

        long uptimeMs = ManagementFactory.getRuntimeMXBean().getUptime();
        long uptimeSec = uptimeMs / 1000;
        long hrs = uptimeSec / 3600;
        long mins = (uptimeSec % 3600) / 60;
        long secs = uptimeSec % 60;

        BackupSnapshot b = inspectLatestBackup();
        String lastRestoreTest = readLastRestoreTest();

        List<Map<String, Object>> scheduledJobs = Collections.emptyList();
        try {
            scheduledJobs = jdbcTemplate.queryForList(
                    "SELECT name, lock_until, locked_at, locked_by FROM shedlock ORDER BY locked_at DESC");
        } catch (Exception ignored) {}

        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        double heapUsedMb = Math.round((heap.getUsed() / (1024.0 * 1024.0)) * 100.0) / 100.0;
        double heapMaxMb = Math.round((heap.getMax() / (1024.0 * 1024.0)) * 100.0) / 100.0;

        File root = new File(".");
        double diskFreeGb = Math.round((root.getUsableSpace() / (1024.0 * 1024.0 * 1024.0)) * 100.0) / 100.0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("version", buildProperties != null ? buildProperties.getVersion() : "6.1.0");
        res.put("commit", gitProperties != null ? gitProperties.getShortCommitId() : "unknown");
        res.put("buildTime", buildProperties != null && buildProperties.getTime() != null ? buildProperties.getTime().toString() : "unknown");
        res.put("uptimeSeconds", uptimeSec);
        res.put("uptimeFormatted", String.format("%dh %dm %ds", hrs, mins, secs));
        res.put("dbLatencyMs", dbLatencyMs);
        res.put("lastBackupTime", b.lastModifiedEpochSec > 0 ? Instant.ofEpochSecond(b.lastModifiedEpochSec).toString() : null);
        res.put("lastBackupSizeBytes", b.sizeBytes);
        res.put("lastBackupStatus", b.lastModifiedEpochSec > 0 ? "AVAILABLE" : "MISSING");
        res.put("lastRestoreTest", lastRestoreTest);
        res.put("outboxQueueDepth", outboxQueueDepth.get());
        res.put("outboxDeadLetterCount", outboxDlqCount.get());
        res.put("scheduledJobs", scheduledJobs);
        res.put("diskUsedPercent", getDiskUsedPercent());
        res.put("diskFreeGb", diskFreeGb);
        res.put("heapUsedMb", heapUsedMb);
        res.put("heapMaxMb", heapMaxMb);
        res.put("heapUsagePercent", getHeapUsedPercent());
        res.put("reconciliationStatus", reconciliationStatus);
        res.put("lastReconciliationAt", lastReconciliationAt);
        res.put("discrepancyCount", nightlyDiscrepancyCount.get());
        res.put("activeAlerts", new ArrayList<>(activeAlerts));
        res.put("lastDigestSummary", lastDigestSummary);
        res.put("indicatorsMeta", Map.of(
                "dbLatencyMs", "Database latency: time to run SELECT 1",
                "heapUsagePercent", "JVM Heap: ManagementFactory heap used / max",
                "diskUsedPercent", "Disk usage: (total - usableSpace) / total on app volume",
                "lastBackupTime", "Backup freshness: newest .sql file mtime in backups/ vs 26h threshold",
                "outboxQueueDepth", "Outbox depth: count of PENDING rows in outbox_events",
                "scheduledJobs", "Scheduled job last-run times from shedlock table"
        ));
        return res;
    }

    private void dispatchS1Alert(String code, String msg) {
        long now = System.currentTimeMillis();
        Long lastSent = alertCooldowns.get(code);
        if (lastSent != null && (now - lastSent) < 3_600_000L) {
            return;
        }
        alertCooldowns.put(code, now);
        log.error("[S1 ALERT] [{}] {}", code, msg);
        emailService.sendOperationalEmail(alertEmail, "[S1 ALERT] Futane Agro ERP: " + code, msg);
        smsService.sendWhatsAppAlert(alertWhatsApp, "[S1 ALERT] Futane ERP (" + code + "): " + msg);
    }

    private int safeCount(String sql) {
        try {
            Integer v = jdbcTemplate.queryForObject(sql, Integer.class);
            return v != null ? v : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    private double getHeapUsedPercent() {
        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        if (heap.getMax() <= 0) return 0.0;
        return Math.round(((double) heap.getUsed() / heap.getMax()) * 1000.0) / 10.0;
    }

    private double getDiskUsedPercent() {
        File root = new File(".");
        long total = root.getTotalSpace();
        long free = root.getUsableSpace();
        if (total <= 0) return 0.0;
        return Math.round((((double) (total - free)) / total) * 1000.0) / 10.0;
    }

    private String readLastRestoreTest() {
        try {
            File f = new File(backupDir, ".last_restore_test");
            if (f.exists()) {
                return Files.readString(f.toPath()).trim();
            }
        } catch (Exception ignored) {}
        return "Not recorded yet";
    }

    private BackupSnapshot inspectLatestBackup() {
        File dir = new File(backupDir);
        if (!dir.exists() || !dir.isDirectory()) return new BackupSnapshot(0, 0, 0.0);
        File[] files = dir.listFiles((d, name) -> name.endsWith(".sql") || name.endsWith(".sql.gz") || name.endsWith(".dump"));
        if (files == null || files.length == 0) return new BackupSnapshot(0, 0, 0.0);
        Arrays.sort(files, Comparator.comparingLong(File::lastModified).reversed());
        File latest = files[0];
        double dropRatio = 0.0;
        if (files.length > 1 && files[1].length() > 0) {
            dropRatio = Math.max(0.0, (double) (files[1].length() - latest.length()) / files[1].length());
        }
        return new BackupSnapshot(latest.lastModified() / 1000, latest.length(), Math.round(dropRatio * 1000.0) / 1000.0);
    }

    private static Map<String, Object> alert(String code, String severity, String message) {
        return Map.of("code", code, "severity", severity, "message", message, "detectedAt", Instant.now().toString());
    }

    private static class BackupSnapshot {
        final long lastModifiedEpochSec;
        final long sizeBytes;
        final double sizeDropRatio;

        BackupSnapshot(long lastModifiedEpochSec, long sizeBytes, double sizeDropRatio) {
            this.lastModifiedEpochSec = lastModifiedEpochSec;
            this.sizeBytes = sizeBytes;
            this.sizeDropRatio = sizeDropRatio;
        }
    }
}
