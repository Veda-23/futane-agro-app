package com.futaneagro.controller;

import com.futaneagro.entity.FeedbackReport;
import com.futaneagro.service.FeedbackReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Problem reporting & triage endpoints.
 */
@RestController
@RequestMapping("/api/feedback")
public class FeedbackReportController {

    private final FeedbackReportService service;

    public FeedbackReportController(FeedbackReportService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> submit(@RequestBody Map<String, Object> payload,
                                                      Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "anonymous";
        String role = authentication != null
                ? authentication.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .findFirst().orElse("ROLE_USER").replace("ROLE_", "")
                : "USER";

        FeedbackReport saved = service.submitReport(payload, username, role);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", saved.getId());
        res.put("referenceNo", saved.getReferenceNo());
        res.put("status", saved.getStatus());
        res.put("correlationId", saved.getCorrelationId());
        res.put("githubIssueUrl", saved.getGithubIssueUrl());
        return ResponseEntity.ok(res);
    }

    @GetMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<FeedbackReport>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String user) {
        return ResponseEntity.ok(service.searchReports(status, severity, module, user));
    }

    @PatchMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<FeedbackReport> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(service.updateReport(id, body));
    }

    @GetMapping("/{id}/audit-context")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> auditContext(@PathVariable Long id) {
        return ResponseEntity.ok(service.getAuditContext(id));
    }

    @GetMapping("/weekly-report")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> weeklyReport(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(service.getWeeklyReport(days));
    }
}
