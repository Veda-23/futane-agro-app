package com.futaneagro.repository;

import com.futaneagro.entity.DebitNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DebitNoteRepository extends JpaRepository<DebitNote, String> {
    List<DebitNote> findByVendorIdOrderByNoteDateDesc(String vendorId);
    List<DebitNote> findByVendorBillId(String vendorBillId);
    List<DebitNote> findAllByOrderByNoteDateDesc();
}
