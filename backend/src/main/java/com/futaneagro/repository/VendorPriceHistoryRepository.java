package com.futaneagro.repository;

import com.futaneagro.entity.VendorPriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VendorPriceHistoryRepository extends JpaRepository<VendorPriceHistory, String> {
    Optional<VendorPriceHistory> findTopByMaterialNameIgnoreCaseAndVendorIdOrderByEffectiveDateDescCreatedAtDesc(
            String materialName, String vendorId);
    List<VendorPriceHistory> findByMaterialNameIgnoreCaseOrderByEffectiveDateDesc(String materialName);
}
