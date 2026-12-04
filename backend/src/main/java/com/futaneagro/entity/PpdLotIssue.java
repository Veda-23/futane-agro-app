package com.futaneagro.entity;

import javax.persistence.*;
import java.math.BigDecimal;

/**
 * Links a production log ({@code t_prd_ppd}) to consumed raw material lots ({@code t_prd_ppd_lot_issue}).
 */
@Entity
@Table(name = "t_prd_ppd_lot_issue", indexes = {
    @Index(name = "idx_prd_pli_ppd", columnList = "ppd_id"),
    @Index(name = "idx_prd_pli_lot", columnList = "lot_id")
})
public class PpdLotIssue extends BaseEntity {

    @Column(name = "ppd_id", nullable = false, length = 36)
    private String ppdId;

    @Column(name = "lot_id", nullable = false, length = 36)
    private String lotId;

    @Column(name = "issued_qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal issuedQtyKg = BigDecimal.ZERO;

    @Column(name = "wastage_qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal wastageQtyKg = BigDecimal.ZERO;

    @Column(name = "regrind_qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal regrindQtyKg = BigDecimal.ZERO;

    @Column(name = "wastage_reason_code", length = 40)
    private String wastageReasonCode;

    @Column(name = "is_fifo_override", nullable = false)
    private boolean fifoOverride = false;

    @Column(name = "override_reason", length = 120)
    private String overrideReason;

    public PpdLotIssue() {}

    public String getPpdId() { return ppdId; }
    public void setPpdId(String ppdId) { this.ppdId = ppdId; }

    public String getLotId() { return lotId; }
    public void setLotId(String lotId) { this.lotId = lotId; }

    public BigDecimal getIssuedQtyKg() { return issuedQtyKg; }
    public void setIssuedQtyKg(BigDecimal issuedQtyKg) { this.issuedQtyKg = issuedQtyKg; }

    public BigDecimal getWastageQtyKg() { return wastageQtyKg; }
    public void setWastageQtyKg(BigDecimal wastageQtyKg) { this.wastageQtyKg = wastageQtyKg; }

    public BigDecimal getRegrindQtyKg() { return regrindQtyKg; }
    public void setRegrindQtyKg(BigDecimal regrindQtyKg) { this.regrindQtyKg = regrindQtyKg; }

    public String getWastageReasonCode() { return wastageReasonCode; }
    public void setWastageReasonCode(String wastageReasonCode) { this.wastageReasonCode = wastageReasonCode; }

    public boolean isFifoOverride() { return fifoOverride; }
    public void setFifoOverride(boolean fifoOverride) { this.fifoOverride = fifoOverride; }

    public String getOverrideReason() { return overrideReason; }
    public void setOverrideReason(String overrideReason) { this.overrideReason = overrideReason; }
}
