package com.futaneagro.repository;

import com.futaneagro.entity.DocSequence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import javax.persistence.LockModeType;
import java.util.Optional;

@Repository
public interface DocSequenceRepository extends JpaRepository<DocSequence, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM DocSequence d WHERE d.tenantId = :tenantId AND d.docType = :docType AND d.fyCode = :fyCode")
    Optional<DocSequence> findForUpdateByTenant(@Param("tenantId") String tenantId,
                                                @Param("docType") String docType,
                                                @Param("fyCode") String fyCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM DocSequence d WHERE d.docType = :docType AND d.fyCode = :fyCode")
    Optional<DocSequence> findForUpdate(@Param("docType") String docType, @Param("fyCode") String fyCode);
}
