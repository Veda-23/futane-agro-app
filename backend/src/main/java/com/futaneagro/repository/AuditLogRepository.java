package com.futaneagro.repository;

import com.futaneagro.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * <h1>AuditLog Repository (Operational Event & User Activity Trace)</h1>
 * <p>
 * Spring Data JPA repository for the {@link AuditLog} entity.
 * Persists and indexes user activity events, record creations, mutations, and deletions across modules.
 * </p>
 *
 * @author Futane Agro ERP Architecture Team
 * @version 2.0
 */
@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, String> {
    @Query("SELECT a FROM AuditLog a WHERE (:lastTimestamp IS NULL OR a.timestamp < :lastTimestamp OR (a.timestamp = :lastTimestamp AND a.id < :lastId)) ORDER BY a.timestamp DESC, a.id DESC")
    List<AuditLog> findKeysetPage(@Param("lastTimestamp") LocalDateTime lastTimestamp, @Param("lastId") String lastId, Pageable pageable);

    @Query("SELECT a FROM AuditLog a WHERE " +
           "(:correlationId IS NOT NULL AND :correlationId <> '' AND (a.newValue LIKE CONCAT('%', :correlationId, '%') OR a.action LIKE CONCAT('%', :correlationId, '%'))) " +
           "OR (:username IS NOT NULL AND :username <> '' AND a.username = :username) " +
           "ORDER BY a.timestamp DESC")
    List<AuditLog> findByCorrelationOrUsername(@Param("correlationId") String correlationId, @Param("username") String username, Pageable pageable);

    java.util.Optional<AuditLog> findTopByOrderByTimestampDescIdDesc();

    List<AuditLog> findTop200ByEntryHashIsNotNullOrderByTimestampAscIdAsc();
}

