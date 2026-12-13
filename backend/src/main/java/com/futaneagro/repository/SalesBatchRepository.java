package com.futaneagro.repository;

import com.futaneagro.entity.SalesBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SalesBatchRepository extends JpaRepository<SalesBatch, String> {
    List<SalesBatch> findBySaleId(String saleId);
    List<SalesBatch> findByFgBatchId(String fgBatchId);
}
