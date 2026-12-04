package com.futaneagro.repository;

import com.futaneagro.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, String> {
    Optional<PurchaseOrder> findByPoNumber(String poNumber);
    List<PurchaseOrder> findByStatusInOrderByPoDateDesc(List<String> statuses);
    List<PurchaseOrder> findAllByOrderByPoDateDesc();
}
