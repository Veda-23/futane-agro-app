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
 * Goods Receipt Note header ({@code t_p2p_grn}).
 * Can be linked to a PurchaseOrder or flagged {@code withoutPo = true}.
 */
@Entity
@Table(name = "t_p2p_grn", uniqueConstraints = {
    @UniqueConstraint(name = "uk_p2p_grn_number", columnNames = {"grn_number"})
}, indexes = {
    @Index(name = "idx_p2p_grn_po", columnList = "po_id"),
    @Index(name = "idx_p2p_grn_vendor", columnList = "vendor_id"),
    @Index(name = "idx_p2p_grn_date", columnList = "receipt_date")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_p2p_grn SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class GoodsReceiptNote extends BaseEntity {

    @Column(name = "grn_number", nullable = false, length = 32)
    private String grnNumber;

    @Column(name = "po_id", length = 36)
    private String poId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @Column(name = "receipt_date", nullable = false)
    private LocalDate receiptDate;

    @Column(name = "without_po", nullable = false)
    private boolean withoutPo = false;

    @Column(name = "vehicle_no", length = 30)
    private String vehicleNo;

    @Column(name = "driver_name", length = 100)
    private String driverName;

    @Column(name = "supplier_challan_no", length = 60)
    private String supplierChallanNo;

    @Column(name = "weighbridge_weight_kg", precision = 12, scale = 3)
    private BigDecimal weighbridgeWeightKg;

    @Column(name = "status", nullable = false, length = 30)
    private String status = "POSTED"; // PENDING_QC, POSTED, REJECTED

    @Column(name = "notes", length = 500)
    private String notes;

    @OneToMany(mappedBy = "grn", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference
    private List<GoodsReceiptLine> lines = new ArrayList<>();

    public GoodsReceiptNote() {}

    public String getGrnNumber() { return grnNumber; }
    public void setGrnNumber(String grnNumber) { this.grnNumber = grnNumber; }

    public String getPoId() { return poId; }
    public void setPoId(String poId) { this.poId = poId; }

    public Vendor getVendor() { return vendor; }
    public void setVendor(Vendor vendor) { this.vendor = vendor; }

    public LocalDate getReceiptDate() { return receiptDate; }
    public void setReceiptDate(LocalDate receiptDate) { this.receiptDate = receiptDate; }

    public boolean isWithoutPo() { return withoutPo; }
    public void setWithoutPo(boolean withoutPo) { this.withoutPo = withoutPo; }

    public String getVehicleNo() { return vehicleNo; }
    public void setVehicleNo(String vehicleNo) { this.vehicleNo = vehicleNo; }

    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }

    public String getSupplierChallanNo() { return supplierChallanNo; }
    public void setSupplierChallanNo(String supplierChallanNo) { this.supplierChallanNo = supplierChallanNo; }

    public BigDecimal getWeighbridgeWeightKg() { return weighbridgeWeightKg; }
    public void setWeighbridgeWeightKg(BigDecimal weighbridgeWeightKg) { this.weighbridgeWeightKg = weighbridgeWeightKg; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public List<GoodsReceiptLine> getLines() { return lines; }
    public void setLines(List<GoodsReceiptLine> lines) { this.lines = lines; }
}
