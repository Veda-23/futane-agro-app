package com.futaneagro.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;

import javax.persistence.*;
import java.math.BigDecimal;

/**
 * Vendor Bill line item ({@code t_p2p_vendor_bill_line}).
 */
@Entity
@Table(name = "t_p2p_vendor_bill_line", indexes = {
    @Index(name = "idx_p2p_vbl_bill", columnList = "vendor_bill_id")
})
public class VendorBillLine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_bill_id", nullable = false)
    @JsonBackReference
    private VendorBill vendorBill;

    @Column(name = "grn_line_id", length = 36)
    private String grnLineId;

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    @Column(name = "hsn_code", length = 20)
    private String hsnCode;

    @Column(name = "billed_qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal billedQty = BigDecimal.ZERO;

    @Column(name = "rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal rate = BigDecimal.ZERO;

    @Column(name = "gst_rate_pct", precision = 5, scale = 2)
    private BigDecimal gstRatePct = BigDecimal.ZERO;

    @Column(name = "taxable_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal taxableAmount = BigDecimal.ZERO;

    @Column(name = "cgst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal cgstAmount = BigDecimal.ZERO;

    @Column(name = "sgst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal sgstAmount = BigDecimal.ZERO;

    @Column(name = "igst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal igstAmount = BigDecimal.ZERO;

    public VendorBillLine() {}

    public VendorBill getVendorBill() { return vendorBill; }
    public void setVendorBill(VendorBill vendorBill) { this.vendorBill = vendorBill; }

    public String getGrnLineId() { return grnLineId; }
    public void setGrnLineId(String grnLineId) { this.grnLineId = grnLineId; }

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public String getHsnCode() { return hsnCode; }
    public void setHsnCode(String hsnCode) { this.hsnCode = hsnCode; }

    public BigDecimal getBilledQty() { return billedQty; }
    public void setBilledQty(BigDecimal billedQty) { this.billedQty = billedQty; }

    public BigDecimal getRate() { return rate; }
    public void setRate(BigDecimal rate) { this.rate = rate; }

    public BigDecimal getGstRatePct() { return gstRatePct; }
    public void setGstRatePct(BigDecimal gstRatePct) { this.gstRatePct = gstRatePct; }

    public BigDecimal getTaxableAmount() { return taxableAmount; }
    public void setTaxableAmount(BigDecimal taxableAmount) { this.taxableAmount = taxableAmount; }

    public BigDecimal getCgstAmount() { return cgstAmount; }
    public void setCgstAmount(BigDecimal cgstAmount) { this.cgstAmount = cgstAmount; }

    public BigDecimal getSgstAmount() { return sgstAmount; }
    public void setSgstAmount(BigDecimal sgstAmount) { this.sgstAmount = sgstAmount; }

    public BigDecimal getIgstAmount() { return igstAmount; }
    public void setIgstAmount(BigDecimal igstAmount) { this.igstAmount = igstAmount; }
}
