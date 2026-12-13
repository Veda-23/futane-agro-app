package com.futaneagro.repository;

import com.futaneagro.entity.DispatchBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DispatchBatchRepository extends JpaRepository<DispatchBatch, String> {
    List<DispatchBatch> findByDispatchId(String dispatchId);
    List<DispatchBatch> findByFgBatchId(String fgBatchId);
}
