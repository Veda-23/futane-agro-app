package com.futaneagro.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Goods Receipt Note line item ({@code t_p2p_grn_line}).
 * Stock and raw material lots are created ONLY from {@code acceptedQty}.
 */
@Entity
@Table(name = "t_p2p_grn_line", indexes = {
    @Index(name = "idx_p2p_grnl_grn", columnList = "grn_id"),
    @Index(name = "idx_p2p_grnl_mat", columnList = "material_name")
})
public class GoodsReceiptLine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "grn_id", nullable = false)
    @JsonBackReference
    private GoodsReceiptNote grn;

    @Column(name = "po_line_id", length = 36)
    private String poLineId;

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @Column(name = "received_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal receivedQty = BigDecimal.ZERO;

    @Column(name = "accepted_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal acceptedQty = BigDecimal.ZERO;

    @Column(name = "rejected_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal rejectedQty = BigDecimal.ZERO;

    @Column(name = "unit_rate", precision = 12, scale = 2)
    private BigDecimal unitRate = BigDecimal.ZERO;

    @Column(name = "rejection_reason", length = 120)
    private String rejectionReason;

    @Column(name = "qc_results_json", columnDefinition = "TEXT")
    private String qcResultsJson;

    @Column(name = "photo_paths_json", columnDefinition = "TEXT")
    private String photoPathsJson;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    public GoodsReceiptLine() {}

    public GoodsReceiptNote getGrn() { return grn; }
    public void setGrn(GoodsReceiptNote grn) { this.grn = grn; }

    public String getPoLineId() { return poLineId; }
    public void setPoLineId(String poLineId) { this.poLineId = poLineId; }

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public BigDecimal getReceivedQty() { return receivedQty; }
    public void setReceivedQty(BigDecimal receivedQty) { this.receivedQty = receivedQty; }

    public BigDecimal getAcceptedQty() { return acceptedQty; }
    public void setAcceptedQty(BigDecimal acceptedQty) { this.acceptedQty = acceptedQty; }

    public BigDecimal getRejectedQty() { return rejectedQty; }
    public void setRejectedQty(BigDecimal rejectedQty) { this.rejectedQty = rejectedQty; }

    public BigDecimal getUnitRate() { return unitRate; }
    public void setUnitRate(BigDecimal unitRate) { this.unitRate = unitRate; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }

    public String getQcResultsJson() { return qcResultsJson; }
    public void setQcResultsJson(String qcResultsJson) { this.qcResultsJson = qcResultsJson; }

    public String getPhotoPathsJson() { return photoPathsJson; }
    public void setPhotoPathsJson(String photoPathsJson) { this.photoPathsJson = photoPathsJson; }

    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
}
