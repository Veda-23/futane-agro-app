package com.futaneagro.repository;

import com.futaneagro.entity.PaymentCollection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * <h1>PaymentCollection Repository (Accounts Receivable Settlement Ledger)</h1>
 * <p>
 * Spring Data JPA repository for the {@link PaymentCollection} entity.
 * Uses {@code @EntityGraph(attributePaths = {"party"})} to fetch wholesale client details in a single query,
 * preventing N+1 overhead during receipt generation, reconciliation, and ledger balance adjustments.
 * </p>
 *
 * @author Futane Agro ERP Architecture Team
 * @version 2.0
 */
@Repository
public interface PaymentCollectionRepository extends JpaRepository<PaymentCollection, String> {
    @EntityGraph(attributePaths = {"party"})
    List<PaymentCollection> findAll();

    @Override
    @EntityGraph(attributePaths = {"party"})
    Page<PaymentCollection> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"party"})
    @Query("SELECT p FROM PaymentCollection p WHERE (:lastDate IS NULL OR p.paymentDate < :lastDate OR (p.paymentDate = :lastDate AND p.id < :lastId)) ORDER BY p.paymentDate DESC, p.id DESC")
    List<PaymentCollection> findKeysetPage(@Param("lastDate") LocalDate lastDate, @Param("lastId") String lastId, Pageable pageable);
}

