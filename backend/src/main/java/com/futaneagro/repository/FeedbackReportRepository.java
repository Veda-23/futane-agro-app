package com.futaneagro.repository;

import com.futaneagro.entity.FeedbackReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface FeedbackReportRepository extends JpaRepository<FeedbackReport, Long> {

    @Transactional(readOnly = true)
    @Query("SELECT f FROM FeedbackReport f WHERE " +
           "(:status IS NULL OR :status = '' OR UPPER(f.status) = UPPER(:status)) AND " +
           "(:severity IS NULL OR :severity = '' OR UPPER(f.severity) = UPPER(:severity)) AND " +
           "(:module IS NULL OR :module = '' OR LOWER(f.moduleName) LIKE LOWER(CONCAT('%', :module, '%'))) AND " +
           "(:username IS NULL OR :username = '' OR LOWER(f.username) LIKE LOWER(CONCAT('%', :username, '%'))) " +
           "ORDER BY f.createdAt DESC")
    List<FeedbackReport> searchReports(
            @Param("status") String status,
            @Param("severity") String severity,
            @Param("module") String module,
            @Param("username") String username
    );

    @Transactional(readOnly = true)
    List<FeedbackReport> findByCreatedAtAfterOrderByCreatedAtDesc(OffsetDateTime since);
}
