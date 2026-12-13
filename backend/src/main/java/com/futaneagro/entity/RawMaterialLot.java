package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Raw material lot ({@code t_inv_raw_lot}), created per accepted GRN line or legacy backfill.
 */
@Entity
@Table(name = "t_inv_raw_lot", uniqueConstraints = {
    @UniqueConstraint(name = "uk_inv_lot_number", columnNames = {"lot_number"})
}, indexes = {
    @Index(name = "idx_inv_lot_mat", columnList = "material_name"),
    @Index(name = "idx_inv_lot_vendor", columnList = "vendor_id"),
    @Index(name = "idx_inv_lot_status", columnList = "status"),
    @Index(name = "idx_inv_lot_recv", columnList = "received_date")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_inv_raw_lot SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class RawMaterialLot extends BaseEntity {

    @Column(name = "lot_number", nullable = false, length = 40)
    private String lotNumber;

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id")
    private Vendor vendor;

    @Column(name = "grn_line_id", length = 36)
    private String grnLineId;

    @Column(name = "received_date", nullable = false)
    private LocalDate receivedDate;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "initial_qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal initialQtyKg = BigDecimal.ZERO;

    @Column(name = "remaining_qty_kg", nullable = false, precision = 12, scale = 3)
    private BigDecimal remainingQtyKg = BigDecimal.ZERO;

    @Column(name = "unit_cost", precision = 12, scale = 2)
    private BigDecimal unitCost = BigDecimal.ZERO;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "OPEN"; // OPEN, DEPLETED, EXPIRED, QUARANTINE

    public RawMaterialLot() {}

    public String getLotNumber() { return lotNumber; }
    public void setLotNumber(String lotNumber) { this.lotNumber = lotNumber; }

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public Vendor getVendor() { return vendor; }
    public void setVendor(Vendor vendor) { this.vendor = vendor; }

    public String getGrnLineId() { return grnLineId; }
    public void setGrnLineId(String grnLineId) { this.grnLineId = grnLineId; }

    public LocalDate getReceivedDate() { return receivedDate; }
    public void setReceivedDate(LocalDate receivedDate) { this.receivedDate = receivedDate; }

    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }

    public BigDecimal getInitialQtyKg() { return initialQtyKg; }
    public void setInitialQtyKg(BigDecimal initialQtyKg) { this.initialQtyKg = initialQtyKg; }

    public BigDecimal getRemainingQtyKg() { return remainingQtyKg; }
    public void setRemainingQtyKg(BigDecimal remainingQtyKg) { this.remainingQtyKg = remainingQtyKg; }

    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
