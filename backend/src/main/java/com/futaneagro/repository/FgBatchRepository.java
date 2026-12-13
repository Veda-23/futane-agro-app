package com.futaneagro.repository;

import com.futaneagro.entity.FgBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FgBatchRepository extends JpaRepository<FgBatch, String> {
    Optional<FgBatch> findByBatchCode(String batchCode);
    Optional<FgBatch> findByPpdId(String ppdId);
    List<FgBatch> findAllByOrderByProductionDateDesc();
}
