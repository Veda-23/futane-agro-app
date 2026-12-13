package com.futaneagro.entity;

import javax.persistence.*;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Persists monthly/on-demand Restore Drill results ({@code t_sys_restore_drill_log})
 * for visibility on the Governance screen ("last successful restore test").
 */
@Entity
@Table(name = "t_sys_restore_drill_log", indexes = {
    @Index(name = "idx_drill_executed_at", columnList = "executed_at")
})
public class RestoreDrillLog extends BaseEntity {

    @Column(name = "executed_at", nullable = false)
    private OffsetDateTime executedAt = OffsetDateTime.now(ZoneOffset.UTC);

    @Column(name = "backup_file", nullable = false, length = 255)
    private String backupFile;

    @Column(name = "status", nullable = false, length = 20)
    private String status; // PASS or FAIL

    @Column(name = "duration_seconds", nullable = false)
    private Double durationSeconds = 0.0;

    @Column(name = "source_sales_count")
    private Long sourceSalesCount;

    @Column(name = "restored_sales_count")
    private Long restoredSalesCount;

    @Column(name = "notes", length = 500)
    private String notes;

    public RestoreDrillLog() {}

    public OffsetDateTime getExecutedAt() { return executedAt; }
    public void setExecutedAt(OffsetDateTime executedAt) { this.executedAt = executedAt; }

    public String getBackupFile() { return backupFile; }
    public void setBackupFile(String backupFile) { this.backupFile = backupFile; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Double getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Double durationSeconds) { this.durationSeconds = durationSeconds; }

    public Long getSourceSalesCount() { return sourceSalesCount; }
    public void setSourceSalesCount(Long sourceSalesCount) { this.sourceSalesCount = sourceSalesCount; }

    public Long getRestoredSalesCount() { return restoredSalesCount; }
    public void setRestoredSalesCount(Long restoredSalesCount) { this.restoredSalesCount = restoredSalesCount; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
