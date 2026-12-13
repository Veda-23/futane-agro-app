package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * <h1>StockMovement Entity (Raw Material Stock Ledger with Reason Codes)</h1>
 * <p>
 * Maps to {@code t_inv_stock_movement}. Tracks inbound, outbound consumption,
 * production wastage, and manual adjustments so raw material balances reconcile:
 * {@code Opening + Purchased - Consumed - Wasted (+/- Adjustments) = Available}.
 * </p>
 */
@Entity
@Table(name = "t_inv_stock_movement", indexes = {
    @Index(name = "idx_sm_date", columnList = "date"),
    @Index(name = "idx_sm_material", columnList = "material_name"),
    @Index(name = "idx_sm_reason", columnList = "reason_code"),
    @Index(name = "idx_sm_ref", columnList = "reference_type,reference_id")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_inv_stock_movement SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class StockMovement extends BaseEntity {

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @Column(name = "movement_type", nullable = false, length = 20)
    private String movementType; // INBOUND, OUTBOUND

    @Column(name = "reason_code", nullable = false, length = 40)
    private String reasonCode; // OPENING, PURCHASE, PRODUCTION_CONSUME, WASTAGE, ADJUSTMENT

    @Column(name = "qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal qtyKg;

    @Column(name = "reference_type", length = 40)
    private String referenceType; // PPD, RAW_MATERIAL, MANUAL

    @Column(name = "reference_id", length = 100)
    private String referenceId;

    @Column(name = "notes", length = 255)
    private String notes;

    /** Optional link to RawMaterialLot for lot-level traceability (null for legacy movements). */
    @Column(name = "lot_id", length = 36)
    private String lotId;

    /** User ID of approver (mandatory for ADJUSTMENT movements). */
    @Column(name = "approved_by", length = 36)
    private String approvedBy;

    /** Unit cost per kg at time of movement (used for FIFO/weighted valuation). */
    @Column(name = "unit_cost", precision = 12, scale = 2)
    private BigDecimal unitCost;

    public StockMovement() {}

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public String getMovementType() { return movementType; }
    public void setMovementType(String movementType) { this.movementType = movementType; }

    public String getReasonCode() { return reasonCode; }
    public void setReasonCode(String reasonCode) { this.reasonCode = reasonCode; }

    public BigDecimal getQtyKg() { return qtyKg; }
    public void setQtyKg(BigDecimal qtyKg) { this.qtyKg = qtyKg; }

    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }

    public String getReferenceId() { return referenceId; }
    public void setReferenceId(String referenceId) { this.referenceId = referenceId; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getLotId() { return lotId; }
    public void setLotId(String lotId) { this.lotId = lotId; }

    public String getApprovedBy() { return approvedBy; }
    public void setApprovedBy(String approvedBy) { this.approvedBy = approvedBy; }

    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }
}
