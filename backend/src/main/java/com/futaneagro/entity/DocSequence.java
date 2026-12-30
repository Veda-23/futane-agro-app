package com.futaneagro.entity;

import javax.persistence.*;

/**
 * Concurrency-safe financial-year document sequence counter ({@code t_sys_doc_sequence}).
 * Guarantees gap-free numbering for PO, GRN, Vendor Bill, Payment, Debit Note, Raw Lot, and FG Batch.
 */
@Entity
@Table(name = "t_sys_doc_sequence", uniqueConstraints = {
    @UniqueConstraint(name = "uk_doc_seq_tenant_type_fy", columnNames = {"tenant_id", "doc_type", "fy_code"})
})
public class DocSequence extends BaseEntity {

    @Column(name = "doc_type", nullable = false, length = 20)
    private String docType;

    @Column(name = "fy_code", nullable = false, length = 16)
    private String fyCode;

    @Column(name = "next_val", nullable = false)
    private Long nextVal = 1L;

    public DocSequence() {}

    public DocSequence(String docType, String fyCode, Long nextVal) {
        this.docType = docType;
        this.fyCode = fyCode;
        this.nextVal = nextVal;
    }

    public String getDocType() { return docType; }
    public void setDocType(String docType) { this.docType = docType; }

    public String getFyCode() { return fyCode; }
    public void setFyCode(String fyCode) { this.fyCode = fyCode; }

    public Long getNextVal() { return nextVal; }
    public void setNextVal(Long nextVal) { this.nextVal = nextVal; }
}
