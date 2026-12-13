package com.futaneagro.entity;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Historical purchase rate per material and vendor ({@code t_p2p_vendor_price_history}).
 */
@Entity
@Table(name = "t_p2p_vendor_price_history", indexes = {
    @Index(name = "idx_p2p_vph_mat_vendor", columnList = "material_name,vendor_id,effective_date")
})
public class VendorPriceHistory extends BaseEntity {

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @Column(name = "vendor_id", nullable = false, length = 36)
    private String vendorId;

    @Column(name = "rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal rate;

    @Column(name = "effective_date", nullable = false)
    private LocalDate effectiveDate;

    @Column(name = "source_type", length = 20)
    private String sourceType; // PO, GRN, LEGACY

    @Column(name = "source_id", length = 36)
    private String sourceId;

    public VendorPriceHistory() {}

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }

    public BigDecimal getRate() { return rate; }
    public void setRate(BigDecimal rate) { this.rate = rate; }

    public LocalDate getEffectiveDate() { return effectiveDate; }
    public void setEffectiveDate(LocalDate effectiveDate) { this.effectiveDate = effectiveDate; }

    public String getSourceType() { return sourceType; }
    public void setSourceType(String sourceType) { this.sourceType = sourceType; }

    public String getSourceId() { return sourceId; }
    public void setSourceId(String sourceId) { this.sourceId = sourceId; }
}
