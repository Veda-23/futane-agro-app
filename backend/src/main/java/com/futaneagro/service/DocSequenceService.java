package com.futaneagro.service;

import com.futaneagro.entity.DocSequence;
import com.futaneagro.repository.DocSequenceRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Generates concurrency-safe, gap-free Indian Financial Year document numbers
 * (e.g., {@code PO/26-27/0001}, {@code GRN/26-27/0001}, {@code LOT/26-27/0001}).
 */
@Service
public class DocSequenceService {

    private final DocSequenceRepository docSequenceRepository;
    private final JdbcTemplate jdbcTemplate;

    public DocSequenceService(DocSequenceRepository docSequenceRepository, JdbcTemplate jdbcTemplate) {
        this.docSequenceRepository = docSequenceRepository;
        this.jdbcTemplate = jdbcTemplate;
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
     * Allocates the next sequential number inside the active transaction using atomic row initialization
     * + pessimistic {@code SELECT ... FOR UPDATE} locking so rollbacks never leave numbering gaps.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public String nextNumber(String docType, LocalDate date) {
        String tenantId = com.futaneagro.security.TenantContext.getTenantIdOrDefault();
        return nextNumberForTenant(tenantId, docType, date);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public String nextNumberForTenant(String tenantId, String docType, LocalDate date) {
        String resolvedTenant = (tenantId != null && !tenantId.isBlank())
                ? tenantId.trim()
                : com.futaneagro.entity.Tenant.DEFAULT_TENANT_ID;
        String fyCode = computeFyCode(date);
        DocSequence seq = docSequenceRepository.findForUpdateByTenant(resolvedTenant, docType, fyCode).orElse(null);
        if (seq == null) {
            jdbcTemplate.update(
                    "INSERT INTO t_sys_doc_sequence (id, tenant_id, doc_type, fy_code, next_val, is_active, is_deleted, version, created_at) " +
                    "VALUES (?, ?, ?, ?, 1, true, false, 0, NOW()) ON CONFLICT (tenant_id, doc_type, fy_code) DO NOTHING",
                    UUID.randomUUID().toString(), resolvedTenant, docType, fyCode);
            seq = docSequenceRepository.findForUpdateByTenant(resolvedTenant, docType, fyCode)
                    .orElseThrow(() -> new IllegalStateException("Failed to initialize DocSequence for " + resolvedTenant + "/" + docType + "/" + fyCode));
        }
        long assigned = seq.getNextVal();
        seq.setNextVal(assigned + 1L);
        docSequenceRepository.save(seq);
        return String.format("%s/%s/%04d", docType, fyCode, assigned);
    }
}
