package com.futaneagro.controller;

import com.futaneagro.entity.AuditLog;
import com.futaneagro.repository.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * <h3>Audit Log REST Controller</h3>
 * <p>
 * Exposes immutable system audit log records for administrative compliance, forensic inspection,
 * and change tracking across the entire Futane Agro ERP database.
 * </p>
 *
 * <h4>Core Responsibilities:</h4>
 * <ul>
 *   <li><b>Strict Access Control:</b> Guarded at class level with {@code @PreAuthorize("hasRole('SUPER_ADMIN')")}
 *       to prevent privilege escalation and unauthorized surveillance of system modifications.</li>
 *   <li><b>Forensic Change Log Retrieval:</b> Provides access to timestamped JSON delta records
 *       detailing table names, affected records, usernames, old values, and new values.</li>
 * </ul>
 *
 * @author Futane Agro Core Engineering
 * @version 2.0
 */
@RestController
@RequestMapping("/api/audit-logs")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AuditLogController {

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private com.futaneagro.service.AuditService auditService;

    /**
     * <b>GET /api/audit-logs</b> - Retrieves audit trail records with keyset & server-side pagination.
     */
    @GetMapping
    public List<AuditLog> getAllAuditLogs(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime lastTimestamp,
            @RequestParam(required = false) String lastId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        if (lastTimestamp != null || lastId != null) {
            List<AuditLog> keyset = auditLogRepository.findKeysetPage(lastTimestamp, lastId, org.springframework.data.domain.PageRequest.of(0, clampedSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<AuditLog> paged = auditLogRepository.findAll(
                org.springframework.data.domain.PageRequest.of(page, clampedSize, org.springframework.data.domain.Sort.by("timestamp").descending()));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }

    /**
     * <b>POST /api/audit-logs</b> - Creates a manual audit log record.
     * <p>
     * <b>How it works:</b> Directly persists the provided {@link AuditLog} entity into the repository.
     * </p>
     * <p>
     * <b>Used for:</b> Recording external or custom administrative governance events.
     * </p>
     *
     * @param log Audit log entity to persist
     * @return Persisted {@link AuditLog} entry
     */
    @PostMapping
    public AuditLog createAuditLog(@RequestBody AuditLog log) {
        auditService.stampHashChain(log);
        return auditLogRepository.save(log);
    }

    /**
     * <b>GET /api/audit-logs/verify-chain</b> - Verifies SHA-256 hash chain integrity of recent chained audit logs.
     */
    @GetMapping("/verify-chain")
    public java.util.Map<String, Object> verifyHashChain() {
        List<AuditLog> chained = auditLogRepository.findTop200ByEntryHashIsNotNullOrderByTimestampAscIdAsc();
        String expectedPrev = null;
        for (AuditLog entry : chained) {
            if (expectedPrev != null && !expectedPrev.equals(entry.getPrevHash())) {
                return java.util.Map.of("valid", false, "checkedCount", chained.size(), "brokenId", entry.getId(), "reason", "prevHash mismatch");
            }
            String recomputed = com.futaneagro.service.AuditService.computeEntryHash(entry.getPrevHash(), entry);
            if (!recomputed.equals(entry.getEntryHash())) {
                return java.util.Map.of("valid", false, "checkedCount", chained.size(), "brokenId", entry.getId(), "reason", "entryHash mismatch");
            }
            expectedPrev = entry.getEntryHash();
        }
        return java.util.Map.of("valid", true, "checkedCount", chained.size());
    }
}


