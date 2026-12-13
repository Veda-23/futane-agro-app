package com.futaneagro.repository;

import com.futaneagro.entity.PpdLotIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PpdLotIssueRepository extends JpaRepository<PpdLotIssue, String> {
    List<PpdLotIssue> findByPpdId(String ppdId);
    List<PpdLotIssue> findByLotId(String lotId);
}
