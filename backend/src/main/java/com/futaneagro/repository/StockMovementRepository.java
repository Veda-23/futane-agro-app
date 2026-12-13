package com.futaneagro.repository;

import com.futaneagro.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, String> {
    List<StockMovement> findByReferenceTypeAndReferenceId(String referenceType, String referenceId);
    List<StockMovement> findByDateBetween(LocalDate fromDate, LocalDate toDate);
}
