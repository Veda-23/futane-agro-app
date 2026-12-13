package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Vendor Debit Note for returns, rejections, and rate differences ({@code t_p2p_debit_note}).
 */
@Entity
@Table(name = "t_p2p_debit_note", uniqueConstraints = {
    @UniqueConstraint(name = "uk_p2p_dn_no", columnNames = {"dn_number"})
}, indexes = {
    @Index(name = "idx_p2p_dn_vendor", columnList = "vendor_id"),
    @Index(name = "idx_p2p_dn_bill", columnList = "vendor_bill_id")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_p2p_debit_note SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class DebitNote extends BaseEntity {

    @Column(name = "dn_number", nullable = false, length = 32)
    private String dnNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @Column(name = "vendor_bill_id", length = 36)
    private String vendorBillId;

    @Column(name = "grn_id", length = 36)
    private String grnId;

    @Column(name = "note_date", nullable = false)
    private LocalDate noteDate;

    @Column(name = "reason_type", nullable = false, length = 30)
    private String reasonType; // RETURN, RATE_DIFF, SHORTAGE

    @Column(name = "taxable_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal taxableAmount = BigDecimal.ZERO;

    @Column(name = "gst_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal gstAmount = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "notes", length = 255)
    private String notes;

    public DebitNote() {}

    public String getDnNumber() { return dnNumber; }
    public void setDnNumber(String dnNumber) { this.dnNumber = dnNumber; }

    public Vendor getVendor() { return vendor; }
    public void setVendor(Vendor vendor) { this.vendor = vendor; }

    public String getVendorBillId() { return vendorBillId; }
    public void setVendorBillId(String vendorBillId) { this.vendorBillId = vendorBillId; }

    public String getGrnId() { return grnId; }
    public void setGrnId(String grnId) { this.grnId = grnId; }

    public LocalDate getNoteDate() { return noteDate; }
    public void setNoteDate(LocalDate noteDate) { this.noteDate = noteDate; }

    public String getReasonType() { return reasonType; }
    public void setReasonType(String reasonType) { this.reasonType = reasonType; }

    public BigDecimal getTaxableAmount() { return taxableAmount; }
    public void setTaxableAmount(BigDecimal taxableAmount) { this.taxableAmount = taxableAmount; }

    public BigDecimal getGstAmount() { return gstAmount; }
    public void setGstAmount(BigDecimal gstAmount) { this.gstAmount = gstAmount; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
