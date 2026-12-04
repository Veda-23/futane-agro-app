package com.futaneagro.repository;

import com.futaneagro.entity.RawMaterialLot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import javax.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

@Repository
public interface RawMaterialLotRepository extends JpaRepository<RawMaterialLot, String> {
    Optional<RawMaterialLot> findByLotNumber(String lotNumber);

    List<RawMaterialLot> findByMaterialNameIgnoreCaseAndStatusOrderByReceivedDateAscCreatedAtAsc(
            String materialName, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM RawMaterialLot l WHERE l.id = :id")
    Optional<RawMaterialLot> findByIdForUpdate(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM RawMaterialLot l WHERE LOWER(l.materialName) = LOWER(:materialName) AND l.status = 'OPEN' AND l.remainingQtyKg > 0 ORDER BY l.receivedDate ASC, l.createdAt ASC")
    List<RawMaterialLot> findOpenFifoLotsForUpdate(@Param("materialName") String materialName);

    List<RawMaterialLot> findByVendorIdOrderByReceivedDateDesc(String vendorId);
    List<RawMaterialLot> findAllByOrderByReceivedDateDesc();
}
