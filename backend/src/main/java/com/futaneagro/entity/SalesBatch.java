package com.futaneagro.entity;

import javax.persistence.*;

/**
 * Links a Sales / Invoice record ({@code t_sal_sales}) to Finished Goods Batches ({@code t_sal_sales_batch}).
 */
@Entity
@Table(name = "t_sal_sales_batch", indexes = {
    @Index(name = "idx_sal_sb_sale", columnList = "sale_id"),
    @Index(name = "idx_sal_sb_batch", columnList = "fg_batch_id")
})
public class SalesBatch extends BaseEntity {

    @Column(name = "sale_id", nullable = false, length = 36)
    private String saleId;

    @Column(name = "fg_batch_id", nullable = false, length = 36)
    private String fgBatchId;

    @Column(name = "qty_billed", nullable = false)
    private Integer qtyBilled = 0;

    public SalesBatch() {}

    public String getSaleId() { return saleId; }
    public void setSaleId(String saleId) { this.saleId = saleId; }

    public String getFgBatchId() { return fgBatchId; }
    public void setFgBatchId(String fgBatchId) { this.fgBatchId = fgBatchId; }

    public Integer getQtyBilled() { return qtyBilled; }
    public void setQtyBilled(Integer qtyBilled) { this.qtyBilled = qtyBilled; }
}
