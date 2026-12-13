package com.futaneagro.repository;

import com.futaneagro.entity.LockedPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LockedPeriodRepository extends JpaRepository<LockedPeriod, Long> {

    @Transactional(readOnly = true)
    @Query("SELECT lp FROM LockedPeriod lp WHERE lp.status = 'CLOSED' " +
           "AND (UPPER(lp.moduleName) = 'ALL' OR LOWER(lp.moduleName) = LOWER(:moduleName)) " +
           "AND :recordDate BETWEEN lp.startDate AND lp.endDate")
    List<LockedPeriod> findActiveLocks(@Param("moduleName") String moduleName, @Param("recordDate") LocalDate recordDate);

    @Transactional(readOnly = true)
    List<LockedPeriod> findAllByOrderByStartDateDesc();
}
