package com.futaneagro.service;

import com.futaneagro.entity.*;
import com.futaneagro.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * End-to-End Traceability service: Raw Material Lots, FIFO/Manual Production Lot Issue,
 * Finished Goods Batches, Dispatch/Sales Batch Linkage, Legacy Backfill, and Recall Reports.
 */
@Service
public class TraceabilityService {

    private final RawMaterialLotRepository lotRepository;
    private final PpdLotIssueRepository ppdLotIssueRepository;
    private final FgBatchRepository fgBatchRepository;
    private final DispatchBatchRepository dispatchBatchRepository;
    private final SalesBatchRepository salesBatchRepository;
    private final PpdRepository ppdRepository;
    private final DispatchRepository dispatchRepository;
    private final SalesRepository salesRepository;
    private final QcTemplateRepository qcTemplateRepository;
    private final DocSequenceService docSequenceService;
    private final StockLedgerService stockLedgerService;
    private final FeatureFlagService featureFlagService;
    private final AuditService auditService;
    private final PlantAnalyticsService plantAnalyticsService;

    public TraceabilityService(RawMaterialLotRepository lotRepository,
                               PpdLotIssueRepository ppdLotIssueRepository,
                               FgBatchRepository fgBatchRepository,
                               DispatchBatchRepository dispatchBatchRepository,
                               SalesBatchRepository salesBatchRepository,
                               PpdRepository ppdRepository,
                               DispatchRepository dispatchRepository,
                               SalesRepository salesRepository,
                               QcTemplateRepository qcTemplateRepository,
                               DocSequenceService docSequenceService,
                               StockLedgerService stockLedgerService,
                               FeatureFlagService featureFlagService,
                               AuditService auditService,
                               PlantAnalyticsService plantAnalyticsService) {
        this.lotRepository = lotRepository;
        this.ppdLotIssueRepository = ppdLotIssueRepository;
        this.fgBatchRepository = fgBatchRepository;
        this.dispatchBatchRepository = dispatchBatchRepository;
        this.salesBatchRepository = salesBatchRepository;
        this.ppdRepository = ppdRepository;
        this.dispatchRepository = dispatchRepository;
        this.salesRepository = salesRepository;
        this.qcTemplateRepository = qcTemplateRepository;
        this.docSequenceService = docSequenceService;
        this.stockLedgerService = stockLedgerService;
        this.featureFlagService = featureFlagService;
        this.auditService = auditService;
        this.plantAnalyticsService = plantAnalyticsService;
    }

    /** Creates one RawMaterialLot per accepted GRN line. */
    @Transactional
    public RawMaterialLot createLotFromGrnLine(GoodsReceiptNote grn, GoodsReceiptLine line) {
        RawMaterialLot lot = new RawMaterialLot();
        lot.setLotNumber(docSequenceService.nextNumber("LOT", grn.getReceiptDate()));
        lot.setMaterialName(line.getMaterialName());
        lot.setVendor(grn.getVendor());
        lot.setGrnLineId(line.getId());
        lot.setReceivedDate(grn.getReceiptDate());
        lot.setInitialQtyKg(line.getAcceptedQty());
        lot.setRemainingQtyKg(line.getAcceptedQty());
        lot.setUnitCost(line.getUnitRate());
        lot.setStatus("OPEN");

        if (line.getExpiryDate() != null) {
            lot.setExpiryDate(line.getExpiryDate());
        } else {
            qcTemplateRepository.findByMaterialNameIgnoreCase(line.getMaterialName()).ifPresent(tpl -> {
                if (tpl.isRequiresExpiry() && tpl.getDefaultShelfLifeDays() != null) {
                    lot.setExpiryDate(grn.getReceiptDate().plusDays(tpl.getDefaultShelfLifeDays()));
                }
            });
        }

        return lotRepository.save(lot);
    }

    @Transactional(readOnly = true)
    public List<RawMaterialLot> listLots() {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        return lotRepository.findAllByOrderByReceivedDateDesc();
    }

    /**
     * Issues raw material lots to a PPD production entry (FIFO by default, or manual override with reason),
     * and creates/updates the corresponding Finished Goods Batch.
     */
    @Transactional
    public Map<String, Object> issueLotsAndCreateFgBatch(String ppdId,
                                                         String materialName,
                                                         BigDecimal totalIssueKg,
                                                         String manualLotId,
                                                         String overrideReason,
                                                         BigDecimal wastageKg,
                                                         BigDecimal regrindKg,
                                                         String wastageReasonCode,
                                                         String machineName) {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        Ppd ppd = ppdRepository.findById(ppdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Production entry (PPD) not found"));

        boolean allowNegative = featureFlagService.isEnabled(FeatureFlagService.ALLOW_NEGATIVE_STOCK);
        List<PpdLotIssue> createdIssues = new ArrayList<>();
        BigDecimal remainingToIssue = totalIssueKg != null ? totalIssueKg : BigDecimal.ZERO;

        if (manualLotId != null && !manualLotId.isBlank()) {
            if (overrideReason == null || overrideReason.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Manual lot selection requires an overrideReason.");
            }
            RawMaterialLot lot = lotRepository.findByIdForUpdate(manualLotId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Selected lot not found"));
            deductLot(lot, remainingToIssue, allowNegative);
            createdIssues.add(saveLotIssue(ppd, lot, remainingToIssue, wastageKg, regrindKg, wastageReasonCode, true, overrideReason));
            remainingToIssue = BigDecimal.ZERO;
        } else {
            List<RawMaterialLot> fifoLots = lotRepository.findOpenFifoLotsForUpdate(materialName);
            for (int i = 0; i < fifoLots.size() && remainingToIssue.signum() > 0; i++) {
                RawMaterialLot lot = fifoLots.get(i);
                BigDecimal take = lot.getRemainingQtyKg().min(remainingToIssue);
                if (i == fifoLots.size() - 1 && remainingToIssue.compareTo(take) > 0 && allowNegative) {
                    take = remainingToIssue;
                }
                if (take.signum() <= 0) continue;
                deductLot(lot, take, allowNegative);
                boolean first = (i == 0);
                createdIssues.add(saveLotIssue(ppd, lot, take,
                        first ? wastageKg : BigDecimal.ZERO,
                        first ? regrindKg : BigDecimal.ZERO,
                        first ? wastageReasonCode : null,
                        false, null));
                remainingToIssue = remainingToIssue.subtract(take);
            }
            if (remainingToIssue.signum() > 0 && !allowNegative) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Insufficient open lot stock for '" + materialName + "'. Short by " + remainingToIssue + " kg.");
            }
        }

        FgBatch batch = fgBatchRepository.findByPpdId(ppdId).orElseGet(() -> {
            FgBatch b = new FgBatch();
            b.setPpdId(ppdId);
            b.setProductionDate(ppd.getDate());
            b.setMachineName(machineName != null ? machineName : "M01");
            b.setShift(ppd.getShift() != null ? ppd.getShift() : "DAY");
            b.setCrateType(ppd.getCrateType());
            b.setQtyProduced(ppd.getSuccessful() != null ? ppd.getSuccessful() : 0);
            b.setQtyRejected(ppd.getRejected() != null ? ppd.getRejected() : 0);
            String seq = docSequenceService.nextNumber("FG", ppd.getDate());
            String code = String.format("%s-%s-%s", seq,
                    b.getMachineName().replaceAll("\\s+", ""),
                    b.getShift().toUpperCase());
            b.setBatchCode(code);
            return fgBatchRepository.save(b);
        });

        auditService.log("FG_BATCH_CREATED", "t_prd_fg_batch", null,
                batch.getBatchCode() + " issues=" + createdIssues.size());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("fgBatch", batch);
        resp.put("lotIssues", createdIssues);
        return resp;
    }

    private void deductLot(RawMaterialLot lot, BigDecimal qty, boolean allowNegative) {
        BigDecimal after = lot.getRemainingQtyKg().subtract(qty);
        if (after.signum() < 0 && !allowNegative) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lot " + lot.getLotNumber() + " has only " + lot.getRemainingQtyKg() + " kg remaining.");
        }
        lot.setRemainingQtyKg(after);
        if (after.signum() <= 0) {
            lot.setStatus("DEPLETED");
        }
        lotRepository.save(lot);
    }

    private PpdLotIssue saveLotIssue(Ppd ppd, RawMaterialLot lot, BigDecimal issued,
                                     BigDecimal wastage, BigDecimal regrind, String reasonCode,
                                     boolean override, String overrideReason) {
        stockLedgerService.recordMovement(
                ppd.getDate(), lot.getMaterialName(), "ISSUE", "PRODUCTION_CONSUME",
                issued, "PPD", ppd.getId(), lot.getId(), auditService.getCurrentUser(),
                lot.getUnitCost(), "Lot " + lot.getLotNumber() + " issued to PPD");

        PpdLotIssue issue = new PpdLotIssue();
        issue.setPpdId(ppd.getId());
        issue.setLotId(lot.getId());
        issue.setIssuedQtyKg(issued);
        issue.setWastageQtyKg(wastage != null ? wastage : BigDecimal.ZERO);
        issue.setRegrindQtyKg(regrind != null ? regrind : BigDecimal.ZERO);
        issue.setWastageReasonCode(reasonCode);
        issue.setFifoOverride(override);
        issue.setOverrideReason(overrideReason);
        return ppdLotIssueRepository.save(issue);
    }

    @Transactional
    public DispatchBatch linkDispatchToBatch(String dispatchId, String fgBatchId, int qty) {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        FgBatch batch = fgBatchRepository.findById(fgBatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "FG Batch not found"));
        dispatchRepository.findById(dispatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dispatch not found"));

        batch.setQtyDispatched(batch.getQtyDispatched() + qty);
        fgBatchRepository.save(batch);

        DispatchBatch db = new DispatchBatch();
        db.setDispatchId(dispatchId);
        db.setFgBatchId(fgBatchId);
        db.setQtyDispatched(qty);
        return dispatchBatchRepository.save(db);
    }

    @Transactional
    public SalesBatch linkSaleToBatch(String saleId, String fgBatchId, int qty) {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        fgBatchRepository.findById(fgBatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "FG Batch not found"));
        salesRepository.findById(saleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sale not found"));

        SalesBatch sb = new SalesBatch();
        sb.setSaleId(saleId);
        sb.setFgBatchId(fgBatchId);
        sb.setQtyBilled(qty);
        return salesBatchRepository.save(sb);
    }

    /** Forward Trace: Raw Lot -> Production Batches -> Dispatches & Customers. */
    @Transactional(readOnly = true)
    public Map<String, Object> forwardTrace(String lotId) {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        RawMaterialLot lot = lotRepository.findById(lotId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found"));
        List<PpdLotIssue> issues = ppdLotIssueRepository.findByLotId(lotId);
        List<Map<String, Object>> batchLinks = new ArrayList<>();
        Set<String> affectedCustomers = new LinkedHashSet<>();

        for (PpdLotIssue issue : issues) {
            fgBatchRepository.findByPpdId(issue.getPpdId()).ifPresent(batch -> {
                Map<String, Object> bMap = new LinkedHashMap<>();
                bMap.put("batchCode", batch.getBatchCode());
                bMap.put("productionDate", batch.getProductionDate());
                bMap.put("crateType", batch.getCrateType());
                bMap.put("issuedKg", issue.getIssuedQtyKg());

                List<String> customers = new ArrayList<>();
                for (DispatchBatch db : dispatchBatchRepository.findByFgBatchId(batch.getId())) {
                    dispatchRepository.findById(db.getDispatchId()).ifPresent(d -> {
                        if (d.getSale() != null && d.getSale().getParty() != null) {
                            String cName = d.getSale().getParty().getPartyName();
                            customers.add(cName + " (" + db.getQtyDispatched() + ")");
                            affectedCustomers.add(cName);
                        }
                    });
                }
                bMap.put("dispatchedTo", customers);
                batchLinks.add(bMap);
            });
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("lot", lot);
        res.put("batches", batchLinks);
        res.put("affectedCustomers", affectedCustomers);
        return res;
    }

    /** Backward Trace: Finished Goods Batch -> Raw Material Lots -> Vendors. */
    @Transactional(readOnly = true)
    public Map<String, Object> backwardTrace(String fgBatchId) {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        FgBatch batch = fgBatchRepository.findById(fgBatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "FG Batch not found"));
        List<PpdLotIssue> issues = ppdLotIssueRepository.findByPpdId(batch.getPpdId());
        List<Map<String, Object>> lotSources = new ArrayList<>();
        for (PpdLotIssue issue : issues) {
            lotRepository.findById(issue.getLotId()).ifPresent(lot -> {
                Map<String, Object> src = new LinkedHashMap<>();
                src.put("lotNumber", lot.getLotNumber());
                src.put("materialName", lot.getMaterialName());
                src.put("vendorName", lot.getVendor() != null ? lot.getVendor().getVendorName() : "LEGACY");
                src.put("receivedDate", lot.getReceivedDate());
                src.put("issuedKg", issue.getIssuedQtyKg());
                src.put("wastageKg", issue.getWastageQtyKg());
                lotSources.add(src);
            });
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("fgBatch", batch);
        res.put("rawLots", lotSources);
        return res;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> lotAgeingReport() {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        LocalDate today = LocalDate.now();
        return lotRepository.findAllByOrderByReceivedDateDesc().stream()
                .filter(l -> l.getRemainingQtyKg().signum() > 0)
                .map(l -> {
                    long ageDays = ChronoUnit.DAYS.between(l.getReceivedDate(), today);
                    String bucket = ageDays <= 30 ? "0-30d" : ageDays <= 60 ? "31-60d" : ageDays <= 90 ? "61-90d" : "90+d";
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("lotNumber", l.getLotNumber());
                    m.put("materialName", l.getMaterialName());
                    m.put("remainingQtyKg", l.getRemainingQtyKg());
                    m.put("ageDays", ageDays);
                    m.put("ageBucket", bucket);
                    m.put("expiryDate", l.getExpiryDate());
                    return m;
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> batchYieldReport() {
        featureFlagService.assertEnabled(FeatureFlagService.TRACEABILITY_LOTS);
        return fgBatchRepository.findAllByOrderByProductionDateDesc().stream()
                .map(b -> {
                    List<PpdLotIssue> issues = ppdLotIssueRepository.findByPpdId(b.getPpdId());
                    BigDecimal issuedKg = issues.stream().map(PpdLotIssue::getIssuedQtyKg).reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal wastedKg = issues.stream().map(PpdLotIssue::getWastageQtyKg).reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal yieldPct = issuedKg.signum() > 0
                            ? issuedKg.subtract(wastedKg).multiply(new BigDecimal("100")).divide(issuedKg, 2, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO;
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("batchCode", b.getBatchCode());
                    m.put("productionDate", b.getProductionDate());
                    m.put("crateType", b.getCrateType());
                    m.put("qtyProduced", b.getQtyProduced());
                    m.put("issuedKg", issuedKg);
                    m.put("wastedKg", wastedKg);
                    m.put("yieldPct", yieldPct);
                    return m;
                })
                .collect(Collectors.toList());
    }

    /**
     * Backfills one LEGACY lot per material so opening lot stock equals current reconciliation stock.
     */
    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> backfillLegacyLots() {
        Map<String, Object> truth = plantAnalyticsService.buildTruthSummary(null, null);
        Map<String, Object> rmSection = (Map<String, Object>) truth.get("rawMaterials");
        List<Map<String, Object>> materials = rmSection != null
                ? (List<Map<String, Object>>) rmSection.get("materials")
                : Collections.emptyList();

        int created = 0;
        List<Map<String, Object>> proof = new ArrayList<>();
        if (materials != null) {
            for (Map<String, Object> mat : materials) {
                String name = (String) mat.get("materialName");
                BigDecimal available = mat.get("availableKg") instanceof BigDecimal
                        ? (BigDecimal) mat.get("availableKg")
                        : BigDecimal.valueOf(((Number) mat.get("availableKg")).doubleValue());

                String sanitized = name.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "-").replaceAll("^-|-$", "");
                String legacyCode = "LEGACY-" + sanitized;
                if (legacyCode.length() > 40) {
                    legacyCode = legacyCode.substring(0, 40);
                }
                if (lotRepository.findByLotNumber(legacyCode).isEmpty() && available.signum() > 0) {
                    RawMaterialLot lot = new RawMaterialLot();
                    lot.setLotNumber(legacyCode);
                    lot.setMaterialName(name);
                    lot.setReceivedDate(LocalDate.now());
                    lot.setInitialQtyKg(available);
                    lot.setRemainingQtyKg(available);
                    lot.setStatus("OPEN");
                    lotRepository.save(lot);
                    created++;
                }
                BigDecimal lotSum = lotRepository.findByMaterialNameIgnoreCaseAndStatusOrderByReceivedDateAscCreatedAtAsc(name, "OPEN")
                        .stream().map(RawMaterialLot::getRemainingQtyKg).reduce(BigDecimal.ZERO, BigDecimal::add);
                proof.add(Map.of("materialName", name, "legacyAvailableKg", available, "lotTotalKg", lotSum));
            }
        }
        return Map.of("legacyLotsCreated", created, "reconciliationProof", proof);
    }
}
