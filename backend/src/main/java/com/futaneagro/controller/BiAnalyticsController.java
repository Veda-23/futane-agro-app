package com.futaneagro.controller;

import com.futaneagro.service.MetricsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * REST API for the Business Intelligence Layer ({@code /api/bi/*}),
 * gated behind {@code bi_analytics_v2_enabled} and enforcing server-side RBAC.
 */
@RestController
@RequestMapping("/api/bi")
public class BiAnalyticsController {

    private final MetricsService metricsService;

    public BiAnalyticsController(MetricsService metricsService) {
        this.metricsService = metricsService;
    }

    @GetMapping("/owner")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> ownerDashboard(
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String partyId,
            @RequestParam(required = false) String crateType) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.getOwnerDashboard(range[0], range[1], partyId, crateType);
    }

    @GetMapping("/sales-collections")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> salesCollections(
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String partyId,
            @RequestParam(required = false) String crateType) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.getSalesCollectionsDashboard(range[0], range[1], partyId, crateType);
    }

    @GetMapping("/production")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR','VIEWER')")
    public Map<String, Object> production(
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.getProductionDashboard(range[0], range[1]);
    }

    @GetMapping("/inventory")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR','VIEWER')")
    public Map<String, Object> inventory(
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.getInventoryDashboard(range[0], range[1]);
    }

    @GetMapping("/finance")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT')")
    public Map<String, Object> finance(
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.getFinanceDashboard(range[0], range[1]);
    }

    @GetMapping("/hr")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT','MANAGER')")
    public Map<String, Object> hr() {
        return metricsService.getHrDashboard();
    }

    @GetMapping("/drill-down")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','OPERATOR','VIEWER')")
    public List<Map<String, Object>> drillDown(
            @RequestParam String metricKey,
            @RequestParam(required = false) String fy,
            @RequestParam(required = false) Integer fiscalMonth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate[] range = metricsService.resolveDateRange(fy, fiscalMonth, from, to);
        return metricsService.drillDown(metricKey, range[0], range[1]);
    }

    @GetMapping("/data-quality")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT')")
    public Map<String, Object> dataQuality() {
        return metricsService.getDataQualityScorecard();
    }

    @PostMapping("/refresh-now")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> refreshNow() {
        return metricsService.refreshReportingNow();
    }
}

