package com.futaneagro.controller;

import com.futaneagro.service.OperationalMonitoringService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Super Admin extended governance health & reconciliation endpoints.
 */
@RestController
@RequestMapping("/api/admin/governance")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class GovernanceMonitoringController {

    private final OperationalMonitoringService monitoringService;

    public GovernanceMonitoringController(OperationalMonitoringService monitoringService) {
        this.monitoringService = monitoringService;
    }

    @GetMapping("/extended-health")
    public ResponseEntity<Map<String, Object>> extendedHealth() {
        return ResponseEntity.ok(monitoringService.getExtendedGovernanceHealth());
    }

    @PostMapping("/reconcile-now")
    public ResponseEntity<Map<String, Object>> reconcileNow() {
        return ResponseEntity.ok(monitoringService.runNightlyReconciliation());
    }
}
