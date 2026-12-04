package com.futaneagro.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Purchase Order line item ({@code t_p2p_po_line}).
 */
@Entity
@Table(name = "t_p2p_po_line", indexes = {
    @Index(name = "idx_p2p_pol_po", columnList = "po_id"),
    @Index(name = "idx_p2p_pol_mat", columnList = "material_name")
})
public class PurchaseOrderLine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "po_id", nullable = false)
    @JsonBackReference
    private PurchaseOrder purchaseOrder;

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @Column(name = "ordered_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal orderedQty = BigDecimal.ZERO;

    @Column(name = "received_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal receivedQty = BigDecimal.ZERO;

    @Column(name = "unit", nullable = false, length = 20)
    private String unit = "kg";

    @Column(name = "rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal rate = BigDecimal.ZERO;

    @Column(name = "line_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal lineAmount = BigDecimal.ZERO;

    @Column(name = "expected_date")
    private LocalDate expectedDate;

    public PurchaseOrderLine() {}

    @PrePersist
    @PreUpdate
    public void computeLineAmount() {
        if (orderedQty != null && rate != null) {
            this.lineAmount = orderedQty.multiply(rate);
        }
    }

    public PurchaseOrder getPurchaseOrder() { return purchaseOrder; }
    public void setPurchaseOrder(PurchaseOrder purchaseOrder) { this.purchaseOrder = purchaseOrder; }

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public BigDecimal getOrderedQty() { return orderedQty; }
    public void setOrderedQty(BigDecimal orderedQty) { this.orderedQty = orderedQty; }

    public BigDecimal getReceivedQty() { return receivedQty; }
    public void setReceivedQty(BigDecimal receivedQty) { this.receivedQty = receivedQty; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public BigDecimal getRate() { return rate; }
    public void setRate(BigDecimal rate) { this.rate = rate; }

    public BigDecimal getLineAmount() { return lineAmount; }
    public void setLineAmount(BigDecimal lineAmount) { this.lineAmount = lineAmount; }

    public LocalDate getExpectedDate() { return expectedDate; }
    public void setExpectedDate(LocalDate expectedDate) { this.expectedDate = expectedDate; }
}
