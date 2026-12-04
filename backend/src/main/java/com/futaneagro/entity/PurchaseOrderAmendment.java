package com.futaneagro.entity;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Purchase Order amendment history ({@code t_p2p_po_amendment}).
 */
@Entity
@Table(name = "t_p2p_po_amendment", indexes = {
    @Index(name = "idx_p2p_poa_po", columnList = "po_id")
})
public class PurchaseOrderAmendment extends BaseEntity {

    @Column(name = "po_id", nullable = false, length = 36)
    private String poId;

    @Column(name = "amendment_no", nullable = false)
    private Integer amendmentNo;

    @Column(name = "reason", nullable = false, length = 255)
    private String reason;

    @Column(name = "previous_total", precision = 14, scale = 2)
    private BigDecimal previousTotal;

    @Column(name = "new_total", precision = 14, scale = 2)
    private BigDecimal newTotal;

    @Column(name = "snapshot_json", columnDefinition = "TEXT")
    private String snapshotJson;

    @Column(name = "amended_by", length = 100)
    private String amendedBy;

    @Column(name = "amended_at", nullable = false)
    private LocalDateTime amendedAt = LocalDateTime.now();

    public PurchaseOrderAmendment() {}

    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }

    public Integer getAmendmentNo() { return amendmentNo; }
    public void setAmendmentNo(Integer amendmentNo) { this.amendmentNo = amendmentNo; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public BigDecimal getPreviousTotal() { return previousTotal; }
    public void setPreviousTotal(BigDecimal previousTotal) { this.previousTotal = previousTotal; }

    public BigDecimal getNewTotal() { return newTotal; }
    public void setNewTotal(BigDecimal newTotal) { this.newTotal = newTotal; }

    public String getSnapshotJson() { return snapshotJson; }
    public void setSnapshotJson(String snapshotJson) { this.snapshotJson = snapshotJson; }

    public String getAmendedBy() { return amendedBy; }
    public void setAmendedBy(String amendedBy) { this.amendedBy = amendedBy; }

    public LocalDateTime getAmendedAt() { return amendedAt; }
    public void setAmendedAt(LocalDateTime amendedAt) { this.amendedAt = amendedAt; }
}
