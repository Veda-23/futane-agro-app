package com.futaneagro.repository;

import com.futaneagro.entity.RestoreDrillLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RestoreDrillLogRepository extends JpaRepository<RestoreDrillLog, String> {
    Optional<RestoreDrillLog> findTopByStatusOrderByExecutedAtDesc(String status);
    List<RestoreDrillLog> findTop20ByOrderByExecutedAtDesc();
}
