package com.futaneagro.entity;

import javax.persistence.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "locked_period")
public class LockedPeriod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "period_name", nullable = false, length = 100)
    private String periodName;

    @Column(name = "module_name", nullable = false, length = 80)
    private String moduleName;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "status", nullable = false, length = 24)
    private String status = "CLOSED";

    @Column(name = "closed_by", length = 120)
    private String closedBy;

    @Column(name = "closed_at", nullable = false)
    private OffsetDateTime closedAt;

    @Column(name = "reopen_reason", columnDefinition = "TEXT")
    private String reopenReason;

    @Column(name = "reopened_by", length = 120)
    private String reopenedBy;

    @Column(name = "reopened_at")
    private OffsetDateTime reopenedAt;

    @PrePersist
    public void onCreate() {
        if (this.closedAt == null) this.closedAt = OffsetDateTime.now(ZoneOffset.UTC);
        if (this.status == null || this.status.isBlank()) this.status = "CLOSED";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPeriodName() { return periodName; }
    public void setPeriodName(String periodName) { this.periodName = periodName; }
    public String getModuleName() { return moduleName; }
    public void setModuleName(String moduleName) { this.moduleName = moduleName; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getClosedBy() { return closedBy; }
    public void setClosedBy(String closedBy) { this.closedBy = closedBy; }
    public OffsetDateTime getClosedAt() { return closedAt; }
    public void setClosedAt(OffsetDateTime closedAt) { this.closedAt = closedAt; }
    public String getReopenReason() { return reopenReason; }
    public void setReopenReason(String reopenReason) { this.reopenReason = reopenReason; }
    public String getReopenedBy() { return reopenedBy; }
    public void setReopenedBy(String reopenedBy) { this.reopenedBy = reopenedBy; }
    public OffsetDateTime getReopenedAt() { return reopenedAt; }
    public void setReopenedAt(OffsetDateTime reopenedAt) { this.reopenedAt = reopenedAt; }
}
