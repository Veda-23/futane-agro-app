package com.futaneagro.controller;

import com.futaneagro.entity.*;
import com.futaneagro.service.TraceabilityService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * REST API for End-to-End Traceability: Raw Material Lots, Production Lot Consumption,
 * Finished Goods Batches, Dispatch/Sales Batch Linkage, and Recall/Ageing/Yield Reports.
 * All endpoints are gated behind feature flag {@code traceability_lots_enabled}.
 */
@RestController
@RequestMapping("/api/traceability")
public class TraceabilityController {

    private final TraceabilityService traceabilityService;

    public TraceabilityController(TraceabilityService traceabilityService) {
        this.traceabilityService = traceabilityService;
    }

    @GetMapping("/lots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR','VIEWER')")
    public List<RawMaterialLot> listLots() {
        return traceabilityService.listLots();
    }

    @PostMapping("/issue-and-batch")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR')")
    public Map<String, Object> issueLotsAndCreateBatch(@RequestBody Map<String, Object> body) {
        String ppdId = (String) body.get("ppdId");
        String materialName = (String) body.get("materialName");
        BigDecimal totalIssueKg = new BigDecimal(body.get("totalIssueKg").toString());
        String manualLotId = (String) body.get("manualLotId");
        String overrideReason = (String) body.get("overrideReason");
        BigDecimal wastageKg = body.get("wastageKg") != null ? new BigDecimal(body.get("wastageKg").toString()) : BigDecimal.ZERO;
        BigDecimal regrindKg = body.get("regrindKg") != null ? new BigDecimal(body.get("regrindKg").toString()) : BigDecimal.ZERO;
        String wastageReasonCode = (String) body.get("wastageReasonCode");
        String machineName = (String) body.get("machineName");
        return traceabilityService.issueLotsAndCreateFgBatch(
                ppdId, materialName, totalIssueKg, manualLotId, overrideReason,
                wastageKg, regrindKg, wastageReasonCode, machineName);
    }

    @PostMapping("/dispatch-link")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR')")
    public DispatchBatch linkDispatch(@RequestBody Map<String, Object> body) {
        return traceabilityService.linkDispatchToBatch(
                (String) body.get("dispatchId"),
                (String) body.get("fgBatchId"),
                ((Number) body.get("qtyDispatched")).intValue());
    }

    @PostMapping("/sales-link")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    public SalesBatch linkSale(@RequestBody Map<String, Object> body) {
        return traceabilityService.linkSaleToBatch(
                (String) body.get("saleId"),
                (String) body.get("fgBatchId"),
                ((Number) body.get("qtyBilled")).intValue());
    }

    @GetMapping("/forward/{lotId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> forwardTrace(@PathVariable String lotId) {
        return traceabilityService.forwardTrace(lotId);
    }

    @GetMapping("/backward/{fgBatchId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> backwardTrace(@PathVariable String fgBatchId) {
        return traceabilityService.backwardTrace(fgBatchId);
    }

    @GetMapping("/reports/lot-ageing")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public List<Map<String, Object>> lotAgeing() {
        return traceabilityService.lotAgeingReport();
    }

    @GetMapping("/reports/batch-yield")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','VIEWER')")
    public List<Map<String, Object>> batchYield() {
        return traceabilityService.batchYieldReport();
    }

    @PostMapping("/backfill-legacy-lots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    public Map<String, Object> backfillLegacyLots() {
        return traceabilityService.backfillLegacyLots();
    }
}
