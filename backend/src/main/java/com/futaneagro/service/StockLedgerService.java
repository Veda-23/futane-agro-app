package com.futaneagro.service;

import com.futaneagro.entity.StockMovement;
import com.futaneagro.repository.RawMaterialRepository;
import com.futaneagro.repository.StockMovementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Append-only Stock Ledger service enforcing locked periods, adjustment approvals,
 * and negative-stock blocking (unless {@code allow_negative_stock} is enabled).
 */
@Service
public class StockLedgerService {

    private final StockMovementRepository stockMovementRepository;
    private final RawMaterialRepository rawMaterialRepository;
    private final LockedPeriodService lockedPeriodService;
    private final FeatureFlagService featureFlagService;
    private final AuditService auditService;

    public StockLedgerService(StockMovementRepository stockMovementRepository,
                              RawMaterialRepository rawMaterialRepository,
                              LockedPeriodService lockedPeriodService,
                              FeatureFlagService featureFlagService,
                              AuditService auditService) {
        this.stockMovementRepository = stockMovementRepository;
        this.rawMaterialRepository = rawMaterialRepository;
        this.lockedPeriodService = lockedPeriodService;
        this.featureFlagService = featureFlagService;
        this.auditService = auditService;
    }

    /**
     * Computes net material balance from raw material receipts + append-only stock movements.
     */
    @Transactional(readOnly = true)
    public BigDecimal getMaterialBalanceKg(String materialName) {
        BigDecimal purchased = rawMaterialRepository.findAll().stream()
                .filter(rm -> rm.getMaterialName() != null && rm.getMaterialName().equalsIgnoreCase(materialName))
                .map(rm -> rm.getWeight() != null ? rm.getWeight() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<StockMovement> movements = stockMovementRepository.findAll();
        BigDecimal net = purchased;
        for (StockMovement sm : movements) {
            if (sm.getMaterialName() == null || !sm.getMaterialName().equalsIgnoreCase(materialName)) continue;
            BigDecimal qty = sm.getQtyKg() != null ? sm.getQtyKg() : BigDecimal.ZERO;
            if ("INBOUND".equalsIgnoreCase(sm.getMovementType()) || "RECEIPT".equalsIgnoreCase(sm.getMovementType())) {
                net = net.add(qty);
            } else if ("OUTBOUND".equalsIgnoreCase(sm.getMovementType()) || "ISSUE".equalsIgnoreCase(sm.getMovementType())) {
                net = net.subtract(qty);
            } else if ("RETURN".equalsIgnoreCase(sm.getMovementType())) {
                net = net.subtract(qty);
            } else if ("ADJUSTMENT".equalsIgnoreCase(sm.getMovementType())) {
                net = net.add(qty);
            }
        }
        return net;
    }

    /**
     * Appends an immutable movement to {@code t_inv_stock_movement}.
     */
    @Transactional
    public StockMovement recordMovement(LocalDate date,
                                        String materialName,
                                        String movementType,
                                        String reasonCode,
                                        BigDecimal qtyKg,
                                        String referenceType,
                                        String referenceId,
                                        String lotId,
                                        String approvedBy,
                                        BigDecimal unitCost,
                                        String notes) {
        LocalDate effectiveDate = date != null ? date : LocalDate.now();
        lockedPeriodService.assertPeriodOpen("INVENTORY", effectiveDate);

        if ("ADJUSTMENT".equalsIgnoreCase(movementType)) {
            if (reasonCode == null || reasonCode.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock adjustment requires a reasonCode.");
            }
            if (approvedBy == null || approvedBy.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock adjustment requires supervisor approval (approvedBy).");
            }
        }

        boolean isDeduction = "OUTBOUND".equalsIgnoreCase(movementType)
                || "ISSUE".equalsIgnoreCase(movementType)
                || "RETURN".equalsIgnoreCase(movementType)
                || ("ADJUSTMENT".equalsIgnoreCase(movementType) && qtyKg.signum() < 0);

        if (isDeduction && !featureFlagService.isEnabled(FeatureFlagService.ALLOW_NEGATIVE_STOCK)) {
            BigDecimal currentBalance = getMaterialBalanceKg(materialName);
            BigDecimal delta = qtyKg.abs();
            if (currentBalance.compareTo(delta) < 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        String.format("Insufficient stock for '%s': available %.3f kg, requested %.3f kg.",
                                materialName, currentBalance, delta));
            }
        }

        StockMovement sm = new StockMovement();
        sm.setDate(effectiveDate);
        sm.setMaterialName(materialName);
        sm.setMovementType(movementType);
        sm.setReasonCode(reasonCode);
        sm.setQtyKg(qtyKg);
        sm.setReferenceType(referenceType);
        sm.setReferenceId(referenceId);
        sm.setLotId(lotId);
        sm.setApprovedBy(approvedBy);
        sm.setUnitCost(unitCost);
        sm.setNotes(notes);

        StockMovement saved = stockMovementRepository.save(sm);
        auditService.log("STOCK_MOVEMENT", "t_inv_stock_movement", null,
                String.format("%s %s %.3f kg (%s) [id=%s]", movementType, materialName, qtyKg, reasonCode, saved.getId()));
        return saved;
    }
}
