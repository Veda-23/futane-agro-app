package com.futaneagro.entity;

import javax.persistence.*;
import java.math.BigDecimal;

/**
 * Allocation of a {@link VendorPayment} against a {@link VendorBill} ({@code t_p2p_payment_allocation}).
 */
@Entity
@Table(name = "t_p2p_payment_allocation", indexes = {
    @Index(name = "idx_p2p_pa_pay", columnList = "payment_id"),
    @Index(name = "idx_p2p_pa_bill", columnList = "vendor_bill_id")
})
public class PaymentAllocation extends BaseEntity {

    @Column(name = "payment_id", nullable = false, length = 36)
    private String paymentId;

    @Column(name = "vendor_bill_id", nullable = false, length = 36)
    private String vendorBillId;

    @Column(name = "allocated_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal allocatedAmount = BigDecimal.ZERO;

    public PaymentAllocation() {}

    public String getPaymentId() { return paymentId; }
    public void setPaymentId(String paymentId) { this.paymentId = paymentId; }

    public String getVendorBillId() { return vendorBillId; }
    public void setVendorBillId(String vendorBillId) { this.vendorBillId = vendorBillId; }

    public BigDecimal getAllocatedAmount() { return allocatedAmount; }
    public void setAllocatedAmount(BigDecimal allocatedAmount) { this.allocatedAmount = allocatedAmount; }
}
