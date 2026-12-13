package com.futaneagro.repository;

import com.futaneagro.entity.GoodsReceiptNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GoodsReceiptNoteRepository extends JpaRepository<GoodsReceiptNote, String> {
    Optional<GoodsReceiptNote> findByGrnNumber(String grnNumber);
    List<GoodsReceiptNote> findByPoIdOrderByReceiptDateDesc(String poId);
    List<GoodsReceiptNote> findAllByOrderByReceiptDateDesc();
}
