package com.futaneagro.repository;

import com.futaneagro.entity.BankTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * <h1>BankTransaction Repository (Financial Reconciliation & Cash Flow Ledger)</h1>
 * <p>
 * Spring Data JPA repository for the {@link BankTransaction} entity.
 * Supports treasury reconciliation, automated inward/outward fund matching,
 * and bank statement synchronization for enterprise auditing.
 * </p>
 *
 * @author Futane Agro ERP Architecture Team
 * @version 2.0
 */
@Repository
public interface BankTransactionRepository extends JpaRepository<BankTransaction, String> {
    @Query("SELECT b FROM BankTransaction b WHERE (:lastDate IS NULL OR b.date < :lastDate OR (b.date = :lastDate AND b.id < :lastId)) ORDER BY b.date DESC, b.id DESC")
    List<BankTransaction> findKeysetPage(@Param("lastDate") LocalDate lastDate, @Param("lastId") String lastId, Pageable pageable);
}

