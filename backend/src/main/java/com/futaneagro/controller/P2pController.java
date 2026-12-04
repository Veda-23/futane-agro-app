package com.futaneagro.controller;

import com.futaneagro.entity.*;
import com.futaneagro.service.P2pBillingPaymentService;
import com.futaneagro.service.P2pProcurementService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * REST API for Procure-to-Pay (Purchase Orders, GRN, QC, Vendor Bills, 3-Way Match,
 * Vendor Payments, Debit Notes, Aging, and CA Purchase GST Register).
 * All endpoints are gated behind feature flag {@code p2p_procurement_enabled}.
 */
@RestController
@RequestMapping("/api/p2p")
public class P2pController {

    private final P2pProcurementService procurementService;
    private final P2pBillingPaymentService billingPaymentService;

    public P2pController(P2pProcurementService procurementService,
                         P2pBillingPaymentService billingPaymentService) {
        this.procurementService = procurementService;
        this.billingPaymentService = billingPaymentService;
    }

    // ─── Dashboard & Reorder ────────────────────────────────────────────────────

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> getDashboard() {
        return billingPaymentService.getDashboardCards();
    }

    @GetMapping("/suggested-pos")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public List<Map<String, Object>> getSuggestedPos() {
        return procurementService.getSuggestedPos();
    }

    @GetMapping("/last-rate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR')")
    public Map<String, Object> getLastRate(@RequestParam String materialName,
                                           @RequestParam(required = false) String vendorId) {
        return procurementService.getLastPurchaseRate(materialName, vendorId);
    }

    // ─── Purchase Orders ────────────────────────────────────────────────────────

    @GetMapping("/purchase-orders")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','OPERATOR','VIEWER')")
    public List<PurchaseOrder> listPos() {
        return procurementService.listPos();
    }

    @PostMapping("/purchase-orders")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public PurchaseOrder createPo(@RequestBody PurchaseOrder req) {
        String vendorId = req.getVendor() != null ? req.getVendor().getId() : null;
        return procurementService.createPo(vendorId, req.getPoDate(), req.getExpectedDate(), req.getNotes(), req.getLines());
    }

    @PostMapping("/purchase-orders/{id}/submit")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public PurchaseOrder submitPo(@PathVariable String id) {
        return procurementService.submitOrApprovePo(id, false);
    }

    @PostMapping("/purchase-orders/{id}/approve")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    public PurchaseOrder approvePo(@PathVariable String id) {
        return procurementService.submitOrApprovePo(id, true);
    }

    @PostMapping("/purchase-orders/{id}/send")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public PurchaseOrder sendPo(@PathVariable String id, @RequestParam(defaultValue = "EMAIL") String channel) {
        return procurementService.sendPo(id, channel);
    }

    @PostMapping("/purchase-orders/{id}/amend")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public PurchaseOrder amendPo(@PathVariable String id,
                                 @RequestParam String reason,
                                 @RequestBody List<PurchaseOrderLine> newLines) {
        return procurementService.amendPo(id, reason, newLines);
    }

    @PostMapping("/purchase-orders/{id}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public PurchaseOrder cancelPo(@PathVariable String id, @RequestParam(defaultValue = "Cancelled") String reason) {
        return procurementService.cancelPo(id, reason);
    }

    // ─── Goods Receipt Notes & QC ───────────────────────────────────────────────

    @GetMapping("/grns")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','OPERATOR','VIEWER')")
    public List<GoodsReceiptNote> listGrns() {
        return procurementService.listGrns();
    }

    @PostMapping("/grns")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR')")
    public GoodsReceiptNote createGrn(@RequestBody GoodsReceiptNote req) {
        return procurementService.createGrn(req);
    }

    @GetMapping("/qc-templates")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','OPERATOR','VIEWER')")
    public List<QcTemplate> listQcTemplates() {
        return procurementService.listQcTemplates();
    }

    @PostMapping("/qc-templates")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public QcTemplate saveQcTemplate(@RequestBody QcTemplate tpl) {
        return procurementService.saveQcTemplate(tpl);
    }

    // ─── Vendor Bills, 3-Way Match, Payments & Debit Notes ──────────────────────

    @GetMapping("/vendor-bills")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public List<VendorBill> listBills() {
        return billingPaymentService.listBills();
    }

    @PostMapping("/vendor-bills")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    public VendorBill createBill(@RequestBody VendorBill req) {
        return billingPaymentService.createVendorBill(req);
    }

    @PostMapping("/vendor-bills/{id}/override-match")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER')")
    public VendorBill overrideMatch(@PathVariable String id, @RequestParam String reason) {
        return billingPaymentService.approveMismatchOverride(id, reason);
    }

    @PostMapping("/vendor-payments")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT')")
    @SuppressWarnings("unchecked")
    public VendorPayment recordPayment(@RequestBody Map<String, Object> body) {
        String vendorId = (String) body.get("vendorId");
        LocalDate payDate = body.get("paymentDate") != null ? LocalDate.parse(body.get("paymentDate").toString()) : LocalDate.now();
        String mode = (String) body.get("mode");
        String ref = (String) body.get("referenceNo");
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        boolean isAdvance = Boolean.TRUE.equals(body.get("isAdvance"));
        String notes = (String) body.get("notes");
        List<Map<String, Object>> allocations = (List<Map<String, Object>>) body.get("allocations");
        return billingPaymentService.recordVendorPayment(vendorId, payDate, mode, ref, amount, isAdvance, notes, allocations);
    }

    @PostMapping("/debit-notes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT')")
    public DebitNote createDebitNote(@RequestBody DebitNote req) {
        return billingPaymentService.createDebitNote(req);
    }

    @GetMapping("/vendors/{vendorId}/ledger")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT','VIEWER')")
    public Map<String, Object> getVendorLedger(@PathVariable String vendorId) {
        return billingPaymentService.getVendorLedgerAndAging(vendorId);
    }

    @GetMapping("/exports/purchase-register")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    public List<Map<String, Object>> exportPurchaseRegister(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return billingPaymentService.getPurchaseRegister(from, to);
    }
}
