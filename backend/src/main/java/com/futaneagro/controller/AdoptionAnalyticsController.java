package com.futaneagro.controller;

import com.futaneagro.service.AdoptionAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Privacy-friendly adoption analytics endpoints (Part 6).
 */
@RestController
public class AdoptionAnalyticsController {

    private final AdoptionAnalyticsService service;

    public AdoptionAnalyticsController(AdoptionAnalyticsService service) {
        this.service = service;
    }

    @GetMapping("/api/adoption/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(Map.of("enabled", service.isEnabled()));
    }

    @PostMapping("/api/adoption/events")
    public ResponseEntity<Map<String, Object>> track(@RequestBody Map<String, Object> body, Authentication auth) {
        if (!service.isEnabled()) {
            return ResponseEntity.ok(Map.of("recorded", false, "reason", "DISABLED_BY_OWNER"));
        }
        String role = auth != null
                ? auth.getAuthorities().stream().map(GrantedAuthority::getAuthority).findFirst().orElse("ROLE_USER").replace("ROLE_", "")
                : "USER";
        String eventType = asStr(body.get("eventType"));
        String screenName = asStr(body.get("screenName"));
        String fieldName = body.get("fieldName") != null ? asStr(body.get("fieldName")) : null;
        Integer durationMs = body.get("durationMs") instanceof Number ? ((Number) body.get("durationMs")).intValue() : null;
        Boolean success = body.get("success") instanceof Boolean ? (Boolean) body.get("success") : Boolean.TRUE;
        String appVersion = asStr(body.get("appVersion"));

        try {
            service.recordEvent(eventType, role, screenName, fieldName, durationMs, success, appVersion);
            return ResponseEntity.ok(Map.of("recorded", true));
        } catch (Exception ex) {
            return ResponseEntity.ok(Map.of("recorded", false, "reason", "TELEMETRY_SKIPPED"));
        }
    }

    @GetMapping("/api/admin/adoption/summary")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> summary(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(service.getSummary(days));
    }

    @PostMapping("/api/admin/adoption/toggle")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> toggle(@RequestBody Map<String, Boolean> body) {
        boolean enable = Boolean.TRUE.equals(body.get("enabled"));
        service.setEnabled(enable);
        return ResponseEntity.ok(Map.of("enabled", service.isEnabled()));
    }

    private static String asStr(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
