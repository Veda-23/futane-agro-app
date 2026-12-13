package com.futaneagro.entity;

import javax.persistence.*;
import java.time.LocalDate;

/**
 * Tracks paper forms entered during post-downtime Backfill Mode ({@code t_sys_paper_form_registry}).
 * Enforces a unique constraint on {@code (module_name, paper_form_no)} so the same paper record
 * cannot be entered twice.
 */
@Entity
@Table(name = "t_sys_paper_form_registry", uniqueConstraints = {
    @UniqueConstraint(name = "uk_paper_form_module_no", columnNames = {"module_name", "paper_form_no"})
}, indexes = {
    @Index(name = "idx_pfr_module_date", columnList = "module_name, transaction_date")
})
public class PaperFormRegistry extends BaseEntity {

    @Column(name = "module_name", nullable = false, length = 40)
    private String moduleName; // SALES, PAYMENT, PRODUCTION, DISPATCH, GRN

    @Column(name = "paper_form_no", nullable = false, length = 60)
    private String paperFormNo;

    @Column(name = "transaction_date", nullable = false)
    private LocalDate transactionDate;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "late_entry", nullable = false)
    private boolean lateEntry = true;

    @Column(name = "linked_record_id", length = 36)
    private String linkedRecordId;

    @Column(name = "entered_by", length = 100)
    private String enteredBy;

    @Column(name = "notes", length = 255)
    private String notes;

    public PaperFormRegistry() {}

    public String getModuleName() { return moduleName; }
    public void setModuleName(String moduleName) { this.moduleName = moduleName; }

    public String getPaperFormNo() { return paperFormNo; }
    public void setPaperFormNo(String paperFormNo) { this.paperFormNo = paperFormNo; }

    public LocalDate getTransactionDate() { return transactionDate; }
    public void setTransactionDate(LocalDate transactionDate) { this.transactionDate = transactionDate; }

    public LocalDate getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDate entryDate) { this.entryDate = entryDate; }

    public boolean isLateEntry() { return lateEntry; }
    public void setLateEntry(boolean lateEntry) { this.lateEntry = lateEntry; }

    public String getLinkedRecordId() { return linkedRecordId; }
    public void setLinkedRecordId(String linkedRecordId) { this.linkedRecordId = linkedRecordId; }

    public String getEnteredBy() { return enteredBy; }
    public void setEnteredBy(String enteredBy) { this.enteredBy = enteredBy; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
