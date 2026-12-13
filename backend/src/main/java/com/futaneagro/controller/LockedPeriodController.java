package com.futaneagro.controller;

import com.futaneagro.entity.LockedPeriod;
import com.futaneagro.service.LockedPeriodService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/locked-periods")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class LockedPeriodController {

    private final LockedPeriodService service;

    public LockedPeriodController(LockedPeriodService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("featureEnabled", service.isFeatureEnabled());
        res.put("periods", service.listAll());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/close")
    public ResponseEntity<LockedPeriod> close(@RequestBody Map<String, String> body, Authentication auth) {
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        return ResponseEntity.ok(service.closePeriod(
                body.getOrDefault("periodName", "Closed Period"),
                body.getOrDefault("moduleName", "ALL"),
                LocalDate.parse(body.get("startDate")),
                LocalDate.parse(body.get("endDate")),
                actor
        ));
    }

    @PostMapping("/{id}/reopen")
    public ResponseEntity<LockedPeriod> reopen(@PathVariable Long id,
                                               @RequestBody Map<String, String> body,
                                               Authentication auth) {
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        return ResponseEntity.ok(service.reopenPeriod(id, body.get("reason"), actor));
    }
}
