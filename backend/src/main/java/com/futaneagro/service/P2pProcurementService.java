package com.futaneagro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.futaneagro.entity.*;
import com.futaneagro.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Procure-to-Pay service for Purchase Orders, Goods Receipt Notes, QC Templates,
 * Vendor Price History, and burn-rate-driven Suggested POs.
 */
@Service
public class P2pProcurementService {

    private final PurchaseOrderRepository poRepository;
    private final PurchaseOrderAmendmentRepository amendmentRepository;
    private final GoodsReceiptNoteRepository grnRepository;
    private final QcTemplateRepository qcTemplateRepository;
    private final VendorPriceHistoryRepository priceHistoryRepository;
    private final VendorRepository vendorRepository;
    private final SettingsRepository settingsRepository;
    private final DocSequenceService docSequenceService;
    private final StockLedgerService stockLedgerService;
    private final LockedPeriodService lockedPeriodService;
    private final FeatureFlagService featureFlagService;
    private final OutboxService outboxService;
    private final AuditService auditService;
    private final PlantAnalyticsService plantAnalyticsService;
    private final TraceabilityService traceabilityService;
    private final ObjectMapper objectMapper;

    public P2pProcurementService(PurchaseOrderRepository poRepository,
                                 PurchaseOrderAmendmentRepository amendmentRepository,
                                 GoodsReceiptNoteRepository grnRepository,
                                 QcTemplateRepository qcTemplateRepository,
                                 VendorPriceHistoryRepository priceHistoryRepository,
                                 VendorRepository vendorRepository,
                                 SettingsRepository settingsRepository,
                                 DocSequenceService docSequenceService,
                                 StockLedgerService stockLedgerService,
                                 LockedPeriodService lockedPeriodService,
                                 FeatureFlagService featureFlagService,
                                 OutboxService outboxService,
                                 AuditService auditService,
                                 PlantAnalyticsService plantAnalyticsService,
                                 TraceabilityService traceabilityService,
                                 ObjectMapper objectMapper) {
        this.poRepository = poRepository;
        this.amendmentRepository = amendmentRepository;
        this.grnRepository = grnRepository;
        this.qcTemplateRepository = qcTemplateRepository;
        this.priceHistoryRepository = priceHistoryRepository;
        this.vendorRepository = vendorRepository;
        this.settingsRepository = settingsRepository;
        this.docSequenceService = docSequenceService;
        this.stockLedgerService = stockLedgerService;
        this.lockedPeriodService = lockedPeriodService;
        this.featureFlagService = featureFlagService;
        this.outboxService = outboxService;
        this.auditService = auditService;
        this.plantAnalyticsService = plantAnalyticsService;
        this.traceabilityService = traceabilityService;
        this.objectMapper = objectMapper;
    }

    // ─── Purchase Orders ────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<PurchaseOrder> listPos() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        return poRepository.findAllByOrderByPoDateDesc();
    }

    @Transactional
    public PurchaseOrder createPo(String vendorId, LocalDate poDate, LocalDate expectedDate,
                                  String notes, List<PurchaseOrderLine> lines) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));
        if ("BLOCKED".equalsIgnoreCase(vendor.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Vendor '" + vendor.getVendorName() + "' is BLOCKED and cannot receive new Purchase Orders.");
        }
        if (lines == null || lines.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Purchase Order must have at least one line.");
        }

        LocalDate effectiveDate = poDate != null ? poDate : LocalDate.now();
        PurchaseOrder po = new PurchaseOrder();
        po.setPoNumber(docSequenceService.nextNumber("PO", effectiveDate));
        po.setVendor(vendor);
        po.setPoDate(effectiveDate);
        po.setExpectedDate(expectedDate);
        po.setNotes(notes);
        po.setStatus("DRAFT");

        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseOrderLine line : lines) {
            line.setPurchaseOrder(po);
            line.computeLineAmount();
            total = total.add(line.getLineAmount());
            po.getLines().add(line);
        }
        po.setTotalAmount(total);

        PurchaseOrder saved = poRepository.save(po);
        auditService.log("PO_CREATED", "t_p2p_purchase_order", null, saved.getPoNumber() + " total=" + total);
        return saved;
    }

    @Transactional
    public PurchaseOrder submitOrApprovePo(String poId, boolean isApproverAction) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        PurchaseOrder po = poRepository.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));

        BigDecimal approvalLimit = getSettingDecimal("p2p_po_approval_limit", new BigDecimal("50000"));
        boolean requiresApproval = po.getTotalAmount().compareTo(approvalLimit) > 0;

        if (!isApproverAction && requiresApproval) {
            po.setStatus("PENDING_APPROVAL");
        } else {
            po.setStatus("APPROVED");
            po.setApprovedBy(auditService.getCurrentUser());
            po.setApprovedAt(LocalDateTime.now());
        }
        PurchaseOrder saved = poRepository.save(po);
        auditService.log("PO_" + saved.getStatus(), "t_p2p_purchase_order", po.getPoNumber(), saved.getStatus());
        return saved;
    }

    @Transactional
    public PurchaseOrder sendPo(String poId, String channel) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        PurchaseOrder po = poRepository.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        if (!"APPROVED".equals(po.getStatus()) && !"SENT".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only APPROVED POs can be sent.");
        }
        po.setStatus("SENT");
        po.setSentAt(LocalDateTime.now());
        PurchaseOrder saved = poRepository.save(po);

        String payload = String.format("{\"poNumber\":\"%s\",\"vendor\":\"%s\",\"channel\":\"%s\",\"total\":%s}",
                saved.getPoNumber(), saved.getVendor().getVendorName(),
                channel != null ? channel : "EMAIL", saved.getTotalAmount());
        outboxService.publishEvent("PURCHASE_ORDER", saved.getId(), "PO_SENT", payload);
        auditService.log("PO_SENT", "t_p2p_purchase_order", saved.getPoNumber(), payload);
        return saved;
    }

    @Transactional
    public PurchaseOrder amendPo(String poId, String reason, List<PurchaseOrderLine> newLines) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amendment reason is required.");
        }
        PurchaseOrder po = poRepository.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        if ("CLOSED".equals(po.getStatus()) || "CANCELLED".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Closed or cancelled PO cannot be amended.");
        }

        List<PurchaseOrderAmendment> existing = amendmentRepository.findByPoIdOrderByAmendmentNoDesc(poId);
        int nextNo = existing.isEmpty() ? 1 : existing.get(0).getAmendmentNo() + 1;

        PurchaseOrderAmendment amendment = new PurchaseOrderAmendment();
        amendment.setPoId(poId);
        amendment.setAmendmentNo(nextNo);
        amendment.setReason(reason);
        amendment.setPreviousTotal(po.getTotalAmount());
        amendment.setAmendedBy(auditService.getCurrentUser());
        try {
            amendment.setSnapshotJson(objectMapper.writeValueAsString(po.getLines()));
        } catch (Exception ignored) {}

        po.getLines().clear();
        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseOrderLine line : newLines) {
            line.setPurchaseOrder(po);
            line.computeLineAmount();
            total = total.add(line.getLineAmount());
            po.getLines().add(line);
        }
        po.setTotalAmount(total);
        po.setStatus("DRAFT");
        amendment.setNewTotal(total);

        amendmentRepository.save(amendment);
        PurchaseOrder saved = poRepository.save(po);
        auditService.log("PO_AMENDED", "t_p2p_purchase_order", po.getPoNumber(), "Amendment #" + nextNo + ": " + reason);
        return saved;
    }

    @Transactional
    public PurchaseOrder cancelPo(String poId, String reason) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        PurchaseOrder po = poRepository.findById(poId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PO not found"));
        if ("PARTIALLY_RECEIVED".equals(po.getStatus()) || "CLOSED".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot cancel a PO that has received goods.");
        }
        po.setStatus("CANCELLED");
        PurchaseOrder saved = poRepository.save(po);
        auditService.log("PO_CANCELLED", "t_p2p_purchase_order", po.getPoNumber(), reason);
        return saved;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getLastPurchaseRate(String materialName, String vendorId) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        Optional<VendorPriceHistory> latest = vendorId != null && !vendorId.isBlank()
                ? priceHistoryRepository.findTopByMaterialNameIgnoreCaseAndVendorIdOrderByEffectiveDateDescCreatedAtDesc(materialName, vendorId)
                : priceHistoryRepository.findByMaterialNameIgnoreCaseOrderByEffectiveDateDesc(materialName).stream().findFirst();
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("materialName", materialName);
        resp.put("vendorId", vendorId);
        resp.put("lastRate", latest.map(VendorPriceHistory::getRate).orElse(null));
        resp.put("effectiveDate", latest.map(VendorPriceHistory::getEffectiveDate).orElse(null));
        return resp;
    }

    /**
     * Suggests PO quantities using actual 30-day rolling consumption from PlantAnalyticsService
     * and configured reorder/safety stock levels (never hardcoded rates).
     */
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getSuggestedPos() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        Map<String, Object> truth = plantAnalyticsService.buildTruthSummary(null, null);
        Map<String, Object> rmSection = (Map<String, Object>) truth.get("rawMaterials");
        List<Map<String, Object>> materials = rmSection != null
                ? (List<Map<String, Object>>) rmSection.get("materials")
                : Collections.emptyList();

        BigDecimal defaultReorderDays = getSettingDecimal("p2p_reorder_cover_days", new BigDecimal("7"));
        BigDecimal targetCoverDays = getSettingDecimal("p2p_target_cover_days", new BigDecimal("21"));

        List<Map<String, Object>> suggestions = new ArrayList<>();
        if (materials != null) {
            for (Map<String, Object> mat : materials) {
                String name = (String) mat.get("materialName");
                BigDecimal available = toBigDecimal(mat.get("availableKg"));
                BigDecimal dailyBurn = toBigDecimal(mat.get("dailyBurnKg"));
                if (dailyBurn.signum() <= 0) {
                    continue; // No usage data -> do not fabricate a suggestion
                }
                BigDecimal daysLeft = available.divide(dailyBurn, 2, RoundingMode.HALF_UP);
                if (daysLeft.compareTo(defaultReorderDays) <= 0) {
                    BigDecimal suggestedQty = dailyBurn.multiply(targetCoverDays).subtract(available)
                            .max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
                    if (suggestedQty.signum() > 0) {
                        Map<String, Object> s = new LinkedHashMap<>();
                        s.put("materialName", name);
                        s.put("availableKg", available);
                        s.put("dailyBurnKg", dailyBurn);
                        s.put("daysOfCover", daysLeft);
                        s.put("suggestedOrderKg", suggestedQty);
                        suggestions.add(s);
                    }
                }
            }
        }
        return suggestions;
    }

    // ─── Goods Receipt Notes (GRN) ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<GoodsReceiptNote> listGrns() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        return grnRepository.findAllByOrderByReceiptDateDesc();
    }

    @Transactional
    public GoodsReceiptNote createGrn(GoodsReceiptNote request) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        LocalDate receiptDate = request.getReceiptDate() != null ? request.getReceiptDate() : LocalDate.now();
        lockedPeriodService.assertPeriodOpen("P2P", receiptDate);

        if (request.getVendor() == null || request.getVendor().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vendor is required for GRN.");
        }
        Vendor vendor = vendorRepository.findById(request.getVendor().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));

        if (request.getLines() == null || request.getLines().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GRN must contain at least one line.");
        }

        PurchaseOrder po = null;
        if (request.getPoId() != null && !request.getPoId().isBlank()) {
            po = poRepository.findById(request.getPoId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Linked PO not found"));
            request.setWithoutPo(false);
        } else {
            request.setWithoutPo(true);
        }

        GoodsReceiptNote grn = new GoodsReceiptNote();
        grn.setGrnNumber(docSequenceService.nextNumber("GRN", receiptDate));
        grn.setPoId(po != null ? po.getId() : null);
        grn.setVendor(vendor);
        grn.setReceiptDate(receiptDate);
        grn.setWithoutPo(request.isWithoutPo());
        grn.setVehicleNo(request.getVehicleNo());
        grn.setDriverName(request.getDriverName());
        grn.setSupplierChallanNo(request.getSupplierChallanNo());
        grn.setWeighbridgeWeightKg(request.getWeighbridgeWeightKg());
        grn.setNotes(request.getNotes());
        grn.setStatus("POSTED");

        for (GoodsReceiptLine line : request.getLines()) {
            BigDecimal rec = nz(line.getReceivedQty());
            BigDecimal acc = nz(line.getAcceptedQty());
            BigDecimal rej = nz(line.getRejectedQty());
            if (acc.add(rej).compareTo(rec) > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Accepted + Rejected quantity cannot exceed Received quantity for " + line.getMaterialName());
            }
            line.setGrn(grn);
            grn.getLines().add(line);
        }

        GoodsReceiptNote saved = grnRepository.saveAndFlush(grn);

        // Post stock, lots, PO receipt progress & price history ONLY on acceptedQty
        for (GoodsReceiptLine line : saved.getLines()) {
            if (line.getAcceptedQty().signum() > 0) {
                String lotId = null;
                if (featureFlagService.isEnabled(FeatureFlagService.TRACEABILITY_LOTS)) {
                    RawMaterialLot lot = traceabilityService.createLotFromGrnLine(saved, line);
                    lotId = lot.getId();
                }

                stockLedgerService.recordMovement(
                        saved.getReceiptDate(),
                        line.getMaterialName(),
                        "RECEIPT",
                        "GRN_ACCEPT",
                        line.getAcceptedQty(),
                        "GRN",
                        saved.getId(),
                        lotId,
                        auditService.getCurrentUser(),
                        line.getUnitRate(),
                        "GRN " + saved.getGrnNumber() + (saved.isWithoutPo() ? " [WITHOUT_PO]" : ""));

                if (line.getUnitRate() != null && line.getUnitRate().signum() > 0) {
                    VendorPriceHistory ph = new VendorPriceHistory();
                    ph.setMaterialName(line.getMaterialName());
                    ph.setVendorId(vendor.getId());
                    ph.setRate(line.getUnitRate());
                    ph.setEffectiveDate(saved.getReceiptDate());
                    ph.setSourceType("GRN");
                    ph.setSourceId(saved.getId());
                    priceHistoryRepository.save(ph);
                }

                if (po != null && line.getPoLineId() != null) {
                    po.getLines().stream()
                            .filter(pl -> pl.getId().equals(line.getPoLineId()))
                            .findFirst()
                            .ifPresent(pl -> pl.setReceivedQty(nz(pl.getReceivedQty()).add(line.getAcceptedQty())));
                }
            }
        }

        if (po != null) {
            boolean allFulfilled = po.getLines().stream()
                    .allMatch(pl -> nz(pl.getReceivedQty()).compareTo(nz(pl.getOrderedQty())) >= 0);
            po.setStatus(allFulfilled ? "CLOSED" : "PARTIALLY_RECEIVED");
            poRepository.save(po);
        }

        auditService.log("GRN_POSTED", "t_p2p_grn", null, saved.getGrnNumber() + " withoutPo=" + saved.isWithoutPo());
        return saved;
    }

    @Transactional(readOnly = true)
    public List<QcTemplate> listQcTemplates() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        return qcTemplateRepository.findAll();
    }

    @Transactional
    public QcTemplate saveQcTemplate(QcTemplate template) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        QcTemplate existing = qcTemplateRepository.findByMaterialNameIgnoreCase(template.getMaterialName())
                .orElse(new QcTemplate());
        existing.setMaterialName(template.getMaterialName());
        existing.setChecksJson(template.getChecksJson());
        existing.setRequiresExpiry(template.isRequiresExpiry());
        existing.setDefaultShelfLifeDays(template.getDefaultShelfLifeDays());
        return qcTemplateRepository.save(existing);
    }

    private BigDecimal getSettingDecimal(String key, BigDecimal fallback) {
        return settingsRepository.findByConfigKey(key)
                .map(s -> {
                    try {
                        return new BigDecimal(s.getConfigValue().trim());
                    } catch (Exception e) {
                        return fallback;
                    }
                })
                .orElse(fallback);
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private static BigDecimal toBigDecimal(Object o) {
        if (o instanceof BigDecimal) return (BigDecimal) o;
        if (o instanceof Number) return BigDecimal.valueOf(((Number) o).doubleValue());
        return BigDecimal.ZERO;
    }
}
