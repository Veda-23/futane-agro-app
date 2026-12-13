package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Vendor payment header ({@code t_p2p_vendor_payment}) supporting bill allocation and advances.
 */
@Entity
@Table(name = "t_p2p_vendor_payment", uniqueConstraints = {
    @UniqueConstraint(name = "uk_p2p_pay_no", columnNames = {"payment_no"})
}, indexes = {
    @Index(name = "idx_p2p_vp_vendor", columnList = "vendor_id"),
    @Index(name = "idx_p2p_vp_date", columnList = "payment_date")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_p2p_vendor_payment SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class VendorPayment extends BaseEntity {

    @Column(name = "payment_no", nullable = false, length = 32)
    private String paymentNo;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate;

    @Column(name = "mode", nullable = false, length = 20)
    private String mode = "NEFT";

    @Column(name = "reference_no", length = 80)
    private String referenceNo;

    @Column(name = "amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "is_advance", nullable = false)
    private boolean advance = false;

    @Column(name = "notes", length = 255)
    private String notes;

    public VendorPayment() {}

    public String getPaymentNo() { return paymentNo; }
    public void setPaymentNo(String paymentNo) { this.paymentNo = paymentNo; }

    public Vendor getVendor() { return vendor; }
    public void setVendor(Vendor vendor) { this.vendor = vendor; }

    public LocalDate getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDate paymentDate) { this.paymentDate = paymentDate; }

    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }

    public String getReferenceNo() { return referenceNo; }
    public void setReferenceNo(String referenceNo) { this.referenceNo = referenceNo; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public boolean isAdvance() { return advance; }
    public void setAdvance(boolean advance) { this.advance = advance; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
