package com.futaneagro.controller;

import com.futaneagro.service.AuditService;
import com.futaneagro.service.MaintenanceModeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Exposes release-engineering operational endpoints such as the Super Admin maintenance banner toggle.
 */
@RestController
@RequestMapping("/api/system")
public class SystemOperationsController {

    @Autowired
    private MaintenanceModeService maintenanceModeService;

    @Autowired
    private AuditService auditService;

    @GetMapping("/maintenance")
    public ResponseEntity<Map<String, Object>> getMaintenanceStatus() {
        return ResponseEntity.ok(buildStatusMap());
    }

    @PostMapping("/maintenance")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> setMaintenanceStatus(@RequestBody Map<String, Object> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        String msg = body.get("message") != null ? String.valueOf(body.get("message")) : null;
        String actor = auditService.getCurrentUser();
        maintenanceModeService.setMaintenance(enabled, msg, actor);
        auditService.log(
                (enabled ? "Enabled" : "Disabled") + " maintenance mode banner",
                "System_Maintenance",
                null,
                "{\"enabled\":" + enabled + ",\"actor\":\"" + actor + "\"}"
        );
        return ResponseEntity.ok(buildStatusMap());
    }

    private Map<String, Object> buildStatusMap() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("enabled", maintenanceModeService.isEnabled());
        res.put("message", maintenanceModeService.getMessage());
        res.put("updatedBy", maintenanceModeService.getUpdatedBy());
        res.put("updatedAt", maintenanceModeService.getUpdatedAt() != null ? maintenanceModeService.getUpdatedAt().toString() : null);
        return res;
    }
}
