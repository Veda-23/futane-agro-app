package com.futaneagro.repository;

import com.futaneagro.entity.VendorPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VendorPaymentRepository extends JpaRepository<VendorPayment, String> {
    List<VendorPayment> findByVendorIdOrderByPaymentDateDesc(String vendorId);
    List<VendorPayment> findAllByOrderByPaymentDateDesc();
}
