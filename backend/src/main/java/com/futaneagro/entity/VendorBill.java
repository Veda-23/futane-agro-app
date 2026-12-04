package com.futaneagro.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Vendor Bill / Purchase Invoice ({@code t_p2p_vendor_bill}).
 * Captures taxable value, CGST/SGST/IGST split, and 3-way match status.
 */
@Entity
@Table(name = "t_p2p_vendor_bill", uniqueConstraints = {
    @UniqueConstraint(name = "uk_p2p_bill_ref", columnNames = {"bill_ref"})
}, indexes = {
    @Index(name = "idx_p2p_vb_vendor", columnList = "vendor_id"),
    @Index(name = "idx_p2p_vb_due", columnList = "due_date"),
    @Index(name = "idx_p2p_vb_match", columnList = "match_status")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_p2p_vendor_bill SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class VendorBill extends BaseEntity {

    @Column(name = "bill_ref", nullable = false, length = 32)
    private String billRef;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @Column(name = "po_id", length = 36)
    private String poId;

    @Column(name = "grn_id", length = 36)
    private String grnId;

    @Column(name = "supplier_bill_no", nullable = false, length = 60)
    private String supplierBillNo;

    @Column(name = "bill_date", nullable = false)
    private LocalDate billDate;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "taxable_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal taxableValue = BigDecimal.ZERO;

    @Column(name = "cgst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal cgstAmount = BigDecimal.ZERO;

    @Column(name = "sgst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal sgstAmount = BigDecimal.ZERO;

    @Column(name = "igst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal igstAmount = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "paid_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(name = "match_status", nullable = false, length = 30)
    private String matchStatus = "PENDING"; // PENDING, MATCHED, TOLERANCE_HOLD, MISMATCH_BLOCKED

    @Column(name = "match_notes", length = 500)
    private String matchNotes;

    @OneToMany(mappedBy = "vendorBill", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference
    private List<VendorBillLine> lines = new ArrayList<>();

    public VendorBill() {}

    public String getBillRef() { return billRef; }
    public void setBillRef(String billRef) { this.billRef = billRef; }

    public Vendor getVendor() { return vendor; }
    public void setVendor(Vendor vendor) { this.vendor = vendor; }

    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }

    public String getGrnId() { return grnId; }
    public void setGrnId(String grnId) { this.grnId = grnId; }

    public String getSupplierBillNo() { return supplierBillNo; }
    public void setSupplierBillNo(String supplierBillNo) { this.supplierBillNo = supplierBillNo; }

    public LocalDate getBillDate() { return billDate; }
    public void setBillDate(LocalDate billDate) { this.billDate = billDate; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public BigDecimal getTaxableValue() { return taxableValue; }
    public void setTaxableValue(BigDecimal taxableValue) { this.taxableValue = taxableValue; }

    public BigDecimal getCgstAmount() { return cgstAmount; }
    public void setCgstAmount(BigDecimal cgstAmount) { this.cgstAmount = cgstAmount; }

    public BigDecimal getSgstAmount() { return sgstAmount; }
    public void setSgstAmount(BigDecimal sgstAmount) { this.sgstAmount = sgstAmount; }

    public BigDecimal getIgstAmount() { return igstAmount; }
    public void setIgstAmount(BigDecimal igstAmount) { this.igstAmount = igstAmount; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public BigDecimal getPaidAmount() { return paidAmount; }
    public void setPaidAmount(BigDecimal paidAmount) { this.paidAmount = paidAmount; }

    public String getMatchStatus() { return matchStatus; }
    public void setMatchStatus(String matchStatus) { this.matchStatus = matchStatus; }

    public String getMatchNotes() { return matchNotes; }
    public void setMatchNotes(String matchNotes) { this.matchNotes = matchNotes; }

    public List<VendorBillLine> getLines() { return lines; }
    public void setLines(List<VendorBillLine> lines) { this.lines = lines; }
}
