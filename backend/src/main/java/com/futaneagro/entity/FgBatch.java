package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.time.LocalDate;

/**
 * Finished goods production batch ({@code t_prd_fg_batch}),
 * keyed by date, machine, shift, and crate type.
 */
@Entity
@Table(name = "t_prd_fg_batch", uniqueConstraints = {
    @UniqueConstraint(name = "uk_prd_fg_batch_code", columnNames = {"batch_code"})
}, indexes = {
    @Index(name = "idx_prd_fgb_ppd", columnList = "ppd_id"),
    @Index(name = "idx_prd_fgb_date", columnList = "production_date")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_prd_fg_batch SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class FgBatch extends BaseEntity {

    @Column(name = "batch_code", nullable = false, length = 64)
    private String batchCode;

    @Column(name = "ppd_id", nullable = false, length = 36)
    private String ppdId;

    @Column(name = "production_date", nullable = false)
    private LocalDate productionDate;

    @Column(name = "machine_name", length = 40)
    private String machineName;

    @Column(name = "shift", length = 20)
    private String shift;

    @Column(name = "crate_type", nullable = false, length = 60)
    private String crateType;

    @Column(name = "qty_produced", nullable = false)
    private Integer qtyProduced = 0;

    @Column(name = "qty_rejected", nullable = false)
    private Integer qtyRejected = 0;

    @Column(name = "qty_dispatched", nullable = false)
    private Integer qtyDispatched = 0;

    public FgBatch() {}

    public String getBatchCode() { return batchCode; }
    public void setBatchCode(String batchCode) { this.batchCode = batchCode; }

    public String getPpdId() { return ppdId; }
    public void setPpdId(String ppdId) { this.ppdId = ppdId; }

    public LocalDate getProductionDate() { return productionDate; }
    public void setProductionDate(LocalDate productionDate) { this.productionDate = productionDate; }

    public String getMachineName() { return machineName; }
    public void setMachineName(String machineName) { this.machineName = machineName; }

    public String getShift() { return shift; }
    public void setShift(String shift) { this.shift = shift; }

    public String getCrateType() { return crateType; }
    public void setCrateType(String crateType) { this.crateType = crateType; }

    public Integer getQtyProduced() { return qtyProduced; }
    public void setQtyProduced(Integer qtyProduced) { this.qtyProduced = qtyProduced; }

    public Integer getQtyRejected() { return qtyRejected; }
    public void setQtyRejected(Integer qtyRejected) { this.qtyRejected = qtyRejected; }

    public Integer getQtyDispatched() { return qtyDispatched; }
    public void setQtyDispatched(Integer qtyDispatched) { this.qtyDispatched = qtyDispatched; }
}
