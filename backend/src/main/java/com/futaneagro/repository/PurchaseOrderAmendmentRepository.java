package com.futaneagro.repository;

import com.futaneagro.entity.PurchaseOrderAmendment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseOrderAmendmentRepository extends JpaRepository<PurchaseOrderAmendment, String> {
    List<PurchaseOrderAmendment> findByPoIdOrderByAmendmentNoDesc(String poId);
}
