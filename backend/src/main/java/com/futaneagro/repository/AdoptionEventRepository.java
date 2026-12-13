package com.futaneagro.repository;

import com.futaneagro.entity.AdoptionEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AdoptionEventRepository extends JpaRepository<AdoptionEvent, Long> {
    @Transactional(readOnly = true)
    List<AdoptionEvent> findByEventDateGreaterThanEqualOrderByCreatedAtDesc(LocalDate since);
}
