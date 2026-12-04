package com.futaneagro.service;

import com.futaneagro.entity.DocSequence;
import com.futaneagro.repository.DocSequenceRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Generates concurrency-safe, gap-free Indian Financial Year document numbers
 * (e.g., {@code PO/26-27/0001}, {@code GRN/26-27/0001}, {@code LOT/26-27/0001}).
 */
@Service
public class DocSequenceService {

    private final DocSequenceRepository docSequenceRepository;

    public DocSequenceService(DocSequenceRepository docSequenceRepository) {
        this.docSequenceRepository = docSequenceRepository;
    }

    /** Computes Indian FY code (April-March), e.g., 2026-12-04 -> "26-27", 2026-02-10 -> "25-26". */
    public static String computeFyCode(LocalDate date) {
        LocalDate effective = date != null ? date : LocalDate.now();
        int year = effective.getYear();
        int startYear = effective.getMonthValue() >= 4 ? year : year - 1;
        int endYear = startYear + 1;
        return String.format("%02d-%02d", startYear % 100, endYear % 100);
    }

    /**
     * Allocates the next sequential number inside the active transaction using pessimistic row locking.
     * Must be called inside a transaction so rollbacks never leave numbering gaps.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public String nextNumber(String docType, LocalDate date) {
        String fyCode = computeFyCode(date);
        DocSequence seq = docSequenceRepository.findForUpdate(docType, fyCode).orElse(null);
        if (seq == null) {
            try {
                seq = docSequenceRepository.saveAndFlush(new DocSequence(docType, fyCode, 1L));
            } catch (DataIntegrityViolationException concurrentInsert) {
                seq = docSequenceRepository.findForUpdate(docType, fyCode)
                        .orElseThrow(() -> concurrentInsert);
            }
        }
        long assigned = seq.getNextVal();
        seq.setNextVal(assigned + 1L);
        docSequenceRepository.save(seq);
        return String.format("%s/%s/%04d", docType, fyCode, assigned);
    }
}
