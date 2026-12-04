package com.futaneagro.repository;

import com.futaneagro.entity.VendorBill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface VendorBillRepository extends JpaRepository<VendorBill, String> {
    List<VendorBill> findByVendorIdOrderByBillDateDesc(String vendorId);
    List<VendorBill> findByMatchStatusInOrderByDueDateAsc(List<String> statuses);
    List<VendorBill> findByDueDateBetweenOrderByDueDateAsc(LocalDate start, LocalDate end);
    List<VendorBill> findAllByOrderByBillDateDesc();
}
