package com.futaneagro.entity;

import javax.persistence.*;

/**
 * Links a Dispatch gate pass ({@code t_log_dispatch}) to Finished Goods Batches ({@code t_log_dispatch_batch}).
 */
@Entity
@Table(name = "t_log_dispatch_batch", indexes = {
    @Index(name = "idx_log_db_disp", columnList = "dispatch_id"),
    @Index(name = "idx_log_db_batch", columnList = "fg_batch_id")
})
public class DispatchBatch extends BaseEntity {

    @Column(name = "dispatch_id", nullable = false, length = 36)
    private String dispatchId;

    @Column(name = "fg_batch_id", nullable = false, length = 36)
    private String fgBatchId;

    @Column(name = "qty_dispatched", nullable = false)
    private Integer qtyDispatched = 0;

    public DispatchBatch() {}

    public String getDispatchId() { return dispatchId; }
    public void setDispatchId(String dispatchId) { this.dispatchId = dispatchId; }

    public String getFgBatchId() { return fgBatchId; }
    public void setFgBatchId(String fgBatchId) { this.fgBatchId = fgBatchId; }

    public Integer getQtyDispatched() { return qtyDispatched; }
    public void setQtyDispatched(Integer qtyDispatched) { this.qtyDispatched = qtyDispatched; }
}
