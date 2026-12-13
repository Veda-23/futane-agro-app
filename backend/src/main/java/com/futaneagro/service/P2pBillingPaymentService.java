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
 * Procure-to-Pay financial matching & settlement service:
 * Vendor Bills, 3-Way Match with configurable tolerances, Vendor Payments,
 * Debit Notes, Vendor Aging, Dashboard KPIs, and CA Purchase GST Register export.
 */
@Service
public class P2pBillingPaymentService {

    private final VendorBillRepository billRepository;
    private final VendorPaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final DebitNoteRepository debitNoteRepository;
    private final PurchaseOrderRepository poRepository;
    private final GoodsReceiptNoteRepository grnRepository;
    private final VendorRepository vendorRepository;
    private final SettingsRepository settingsRepository;
    private final DocSequenceService docSequenceService;
    private final LockedPeriodService lockedPeriodService;
    private final FeatureFlagService featureFlagService;
    private final AuditService auditService;

    public P2pBillingPaymentService(VendorBillRepository billRepository,
                                     VendorPaymentRepository paymentRepository,
                                     PaymentAllocationRepository allocationRepository,
                                     DebitNoteRepository debitNoteRepository,
                                     PurchaseOrderRepository poRepository,
                                     GoodsReceiptNoteRepository grnRepository,
                                     VendorRepository vendorRepository,
                                     SettingsRepository settingsRepository,
                                     DocSequenceService docSequenceService,
                                     LockedPeriodService lockedPeriodService,
                                     FeatureFlagService featureFlagService,
                                     AuditService auditService) {
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
        this.allocationRepository = allocationRepository;
        this.debitNoteRepository = debitNoteRepository;
        this.poRepository = poRepository;
        this.grnRepository = grnRepository;
        this.vendorRepository = vendorRepository;
        this.settingsRepository = settingsRepository;
        this.docSequenceService = docSequenceService;
        this.lockedPeriodService = lockedPeriodService;
        this.featureFlagService = featureFlagService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<VendorBill> listBills() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        return billRepository.findAllByOrderByBillDateDesc();
    }

    /**
     * Records a Vendor Bill with explicit GST split (CGST/SGST/IGST) and executes 3-way match.
     */
    @Transactional
    public VendorBill createVendorBill(VendorBill req) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        LocalDate billDate = req.getBillDate() != null ? req.getBillDate() : LocalDate.now();
        lockedPeriodService.assertPeriodOpen("P2P", billDate);

        if (req.getVendor() == null || req.getVendor().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vendor is required.");
        }
        Vendor vendor = vendorRepository.findById(req.getVendor().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));

        VendorBill bill = new VendorBill();
        bill.setBillRef(docSequenceService.nextNumber("BILL", billDate));
        bill.setVendor(vendor);
        bill.setPoId(req.getPoId());
        bill.setGrnId(req.getGrnId());
        bill.setSupplierBillNo(req.getSupplierBillNo());
        bill.setBillDate(billDate);
        int terms = vendor.getPaymentTermsDays() != null ? vendor.getPaymentTermsDays() : 30;
        bill.setDueDate(req.getDueDate() != null ? req.getDueDate() : billDate.plusDays(terms));

        BigDecimal taxable = BigDecimal.ZERO;
        BigDecimal cgst = BigDecimal.ZERO;
        BigDecimal sgst = BigDecimal.ZERO;
        BigDecimal igst = BigDecimal.ZERO;

        if (req.getLines() != null && !req.getLines().isEmpty()) {
            for (VendorBillLine line : req.getLines()) {
                line.setVendorBill(bill);
                taxable = taxable.add(nz(line.getTaxableAmount()));
                cgst = cgst.add(nz(line.getCgstAmount()));
                sgst = sgst.add(nz(line.getSgstAmount()));
                igst = igst.add(nz(line.getIgstAmount()));
                bill.getLines().add(line);
            }
        } else {
            taxable = nz(req.getTaxableValue());
            cgst = nz(req.getCgstAmount());
            sgst = nz(req.getSgstAmount());
            igst = nz(req.getIgstAmount());
        }

        bill.setTaxableValue(taxable);
        bill.setCgstAmount(cgst);
        bill.setSgstAmount(sgst);
        bill.setIgstAmount(igst);
        bill.setTotalAmount(taxable.add(cgst).add(sgst).add(igst));

        evaluateThreeWayMatch(bill);

        VendorBill saved = billRepository.save(bill);
        auditService.log("VENDOR_BILL_CREATED", "t_p2p_vendor_bill", null,
                saved.getBillRef() + " match=" + saved.getMatchStatus() + " total=" + saved.getTotalAmount());
        return saved;
    }

    private void evaluateThreeWayMatch(VendorBill bill) {
        if (bill.getGrnId() == null || bill.getGrnId().isBlank()) {
            bill.setMatchStatus("MISMATCH_BLOCKED");
            bill.setMatchNotes("No GRN linked for 3-way match.");
            return;
        }
        GoodsReceiptNote grn = grnRepository.findById(bill.getGrnId()).orElse(null);
        if (grn == null) {
            bill.setMatchStatus("MISMATCH_BLOCKED");
            bill.setMatchNotes("Linked GRN not found.");
            return;
        }
        PurchaseOrder po = (bill.getPoId() != null && !bill.getPoId().isBlank())
                ? poRepository.findById(bill.getPoId()).orElse(null)
                : (grn.getPoId() != null ? poRepository.findById(grn.getPoId()).orElse(null) : null);

        BigDecimal qtyTolPct = getSettingDecimal("p2p_qty_tolerance_pct", new BigDecimal("2.0"));
        BigDecimal priceTolPct = getSettingDecimal("p2p_price_tolerance_pct", new BigDecimal("1.0"));

        BigDecimal totalGrnAccepted = grn.getLines().stream()
                .map(l -> nz(l.getAcceptedQty()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalBilledQty = bill.getLines().stream()
                .map(l -> nz(l.getBilledQty()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<String> notes = new ArrayList<>();
        if (totalGrnAccepted.signum() > 0 && totalBilledQty.signum() > 0) {
            BigDecimal qtyDiffPct = totalBilledQty.subtract(totalGrnAccepted).abs()
                    .multiply(new BigDecimal("100"))
                    .divide(totalGrnAccepted, 2, RoundingMode.HALF_UP);
            if (qtyDiffPct.compareTo(qtyTolPct) > 0) {
                notes.add("Qty variance " + qtyDiffPct + "% exceeds tolerance " + qtyTolPct + "%");
            }
        }

        if (po != null && po.getTotalAmount().signum() > 0) {
            BigDecimal poExpectedTaxable = grn.getLines().stream()
                    .map(gl -> nz(gl.getAcceptedQty()).multiply(nz(gl.getUnitRate())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (poExpectedTaxable.signum() > 0) {
                BigDecimal priceDiffPct = bill.getTaxableValue().subtract(poExpectedTaxable).abs()
                        .multiply(new BigDecimal("100"))
                        .divide(poExpectedTaxable, 2, RoundingMode.HALF_UP);
                if (priceDiffPct.compareTo(priceTolPct) > 0) {
                    notes.add("Price variance " + priceDiffPct + "% exceeds tolerance " + priceTolPct + "%");
                }
            }
        }

        if (notes.isEmpty()) {
            bill.setMatchStatus("MATCHED");
            bill.setMatchNotes("3-way match passed within tolerance.");
        } else {
            bill.setMatchStatus("MISMATCH_BLOCKED");
            bill.setMatchNotes(String.join("; ", notes));
        }
    }

    @Transactional
    public VendorBill approveMismatchOverride(String billId, String reason) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        VendorBill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor bill not found"));
        String oldStatus = bill.getMatchStatus();
        bill.setMatchStatus("MATCHED");
        bill.setMatchNotes("Override approved by " + auditService.getCurrentUser() + ": " + reason);
        VendorBill saved = billRepository.save(bill);
        auditService.log("VENDOR_BILL_MATCH_OVERRIDE", "t_p2p_vendor_bill", oldStatus, saved.getMatchNotes());
        return saved;
    }

    /**
     * Records a Vendor Payment allocated to MATCHED bills or marked as an Advance.
     */
    @Transactional
    public VendorPayment recordVendorPayment(String vendorId, LocalDate paymentDate, String mode,
                                             String referenceNo, BigDecimal amount, boolean isAdvance,
                                             String notes, List<Map<String, Object>> allocations) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        LocalDate effectiveDate = paymentDate != null ? paymentDate : LocalDate.now();
        lockedPeriodService.assertPeriodOpen("P2P", effectiveDate);

        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));

        VendorPayment pay = new VendorPayment();
        pay.setPaymentNo(docSequenceService.nextNumber("PAY", effectiveDate));
        pay.setVendor(vendor);
        pay.setPaymentDate(effectiveDate);
        pay.setMode(mode != null ? mode : "NEFT");
        pay.setReferenceNo(referenceNo);
        pay.setAmount(nz(amount));
        pay.setAdvance(isAdvance);
        pay.setNotes(notes);

        VendorPayment saved = paymentRepository.saveAndFlush(pay);

        if (allocations != null && !allocations.isEmpty()) {
            BigDecimal allocatedSum = BigDecimal.ZERO;
            for (Map<String, Object> alloc : allocations) {
                String billId = (String) alloc.get("vendorBillId");
                BigDecimal allocAmt = new BigDecimal(alloc.get("allocatedAmount").toString());
                VendorBill bill = billRepository.findById(billId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found: " + billId));
                if ("MISMATCH_BLOCKED".equals(bill.getMatchStatus())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Bill " + bill.getBillRef() + " is MISMATCH_BLOCKED and cannot be paid without override.");
                }
                PaymentAllocation pa = new PaymentAllocation();
                pa.setPaymentId(saved.getId());
                pa.setVendorBillId(bill.getId());
                pa.setAllocatedAmount(allocAmt);
                allocationRepository.save(pa);

                bill.setPaidAmount(nz(bill.getPaidAmount()).add(allocAmt));
                billRepository.save(bill);
                allocatedSum = allocatedSum.add(allocAmt);
            }
            if (allocatedSum.compareTo(saved.getAmount()) > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Allocated amount exceeds payment amount.");
            }
        }

        auditService.log("VENDOR_PAYMENT_POSTED", "t_p2p_vendor_payment", null,
                saved.getPaymentNo() + " vendor=" + vendor.getVendorName() + " amount=" + saved.getAmount());
        return saved;
    }

    @Transactional
    public DebitNote createDebitNote(DebitNote req) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        LocalDate noteDate = req.getNoteDate() != null ? req.getNoteDate() : LocalDate.now();
        lockedPeriodService.assertPeriodOpen("P2P", noteDate);

        Vendor vendor = vendorRepository.findById(req.getVendor().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found"));

        DebitNote dn = new DebitNote();
        dn.setDnNumber(docSequenceService.nextNumber("DN", noteDate));
        dn.setVendor(vendor);
        dn.setVendorBillId(req.getVendorBillId());
        dn.setGrnId(req.getGrnId());
        dn.setNoteDate(noteDate);
        dn.setReasonType(req.getReasonType() != null ? req.getReasonType() : "RETURN");
        dn.setTaxableAmount(nz(req.getTaxableAmount()));
        dn.setGstAmount(nz(req.getGstAmount()));
        dn.setTotalAmount(dn.getTaxableAmount().add(dn.getGstAmount()));
        dn.setNotes(req.getNotes());

        DebitNote saved = debitNoteRepository.save(dn);
        if (saved.getVendorBillId() != null && !saved.getVendorBillId().isBlank()) {
            billRepository.findById(saved.getVendorBillId()).ifPresent(b -> {
                b.setPaidAmount(nz(b.getPaidAmount()).add(saved.getTotalAmount()));
                billRepository.save(b);
            });
        }
        auditService.log("DEBIT_NOTE_CREATED", "t_p2p_debit_note", null,
                saved.getDnNumber() + " total=" + saved.getTotalAmount());
        return saved;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getVendorLedgerAndAging(String vendorId) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        List<VendorBill> bills = billRepository.findByVendorIdOrderByBillDateDesc(vendorId);
        List<VendorPayment> payments = paymentRepository.findByVendorIdOrderByPaymentDateDesc(vendorId);
        List<DebitNote> debitNotes = debitNoteRepository.findByVendorIdOrderByNoteDateDesc(vendorId);

        BigDecimal totalBilled = bills.stream().map(VendorBill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaid = payments.stream().map(VendorPayment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDebitNotes = debitNotes.stream().map(DebitNote::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal netPayable = totalBilled.subtract(totalPaid).subtract(totalDebitNotes);

        LocalDate today = LocalDate.now();
        BigDecimal b0_30 = BigDecimal.ZERO, b31_60 = BigDecimal.ZERO, b61_90 = BigDecimal.ZERO, b90Plus = BigDecimal.ZERO;
        for (VendorBill b : bills) {
            BigDecimal outstanding = nz(b.getTotalAmount()).subtract(nz(b.getPaidAmount()));
            if (outstanding.signum() <= 0) continue;
            long days = ChronoUnit.DAYS.between(b.getDueDate(), today);
            if (days <= 30) b0_30 = b0_30.add(outstanding);
            else if (days <= 60) b31_60 = b31_60.add(outstanding);
            else if (days <= 90) b61_90 = b61_90.add(outstanding);
            else b90Plus = b90Plus.add(outstanding);
        }

        Map<String, Object> aging = new LinkedHashMap<>();
        aging.put("0_30", b0_30);
        aging.put("31_60", b31_60);
        aging.put("61_90", b61_90);
        aging.put("90_plus", b90Plus);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("vendorId", vendorId);
        resp.put("totalBilled", totalBilled);
        resp.put("totalPaid", totalPaid);
        resp.put("totalDebitNotes", totalDebitNotes);
        resp.put("netPayable", netPayable);
        resp.put("aging", aging);
        resp.put("bills", bills);
        resp.put("payments", payments);
        resp.put("debitNotes", debitNotes);
        return resp;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardCards() {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        List<PurchaseOrder> openPos = poRepository.findByStatusInOrderByPoDateDesc(
                Arrays.asList("DRAFT", "PENDING_APPROVAL", "APPROVED", "SENT", "PARTIALLY_RECEIVED"));
        List<VendorBill> mismatchBills = billRepository.findByMatchStatusInOrderByDueDateAsc(
                Arrays.asList("PENDING", "TOLERANCE_HOLD", "MISMATCH_BLOCKED"));
        LocalDate today = LocalDate.now();
        List<VendorBill> dueThisWeek = billRepository.findByDueDateBetweenOrderByDueDateAsc(today, today.plusDays(7)).stream()
                .filter(b -> nz(b.getTotalAmount()).subtract(nz(b.getPaidAmount())).signum() > 0)
                .collect(Collectors.toList());

        Map<String, BigDecimal> spendByVendor = new LinkedHashMap<>();
        for (VendorBill b : billRepository.findAllByOrderByBillDateDesc()) {
            String vName = b.getVendor() != null ? b.getVendor().getVendorName() : "Unknown";
            spendByVendor.merge(vName, nz(b.getTotalAmount()), BigDecimal::add);
        }
        List<Map<String, Object>> topVendors = spendByVendor.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(5)
                .map(e -> Map.<String, Object>of("vendorName", e.getKey(), "totalSpend", e.getValue()))
                .collect(Collectors.toList());

        Map<String, Object> cards = new LinkedHashMap<>();
        cards.put("openPoCount", openPos.size());
        cards.put("openPoValue", openPos.stream().map(PurchaseOrder::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
        cards.put("pendingGrnCount", openPos.stream().filter(p -> "SENT".equals(p.getStatus()) || "PARTIALLY_RECEIVED".equals(p.getStatus())).count());
        cards.put("billsAwaitingMatchCount", mismatchBills.size());
        cards.put("payablesDueThisWeekCount", dueThisWeek.size());
        cards.put("payablesDueThisWeekAmount", dueThisWeek.stream()
                .map(b -> nz(b.getTotalAmount()).subtract(nz(b.getPaidAmount())))
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        cards.put("topVendorsBySpend", topVendors);
        return cards;
    }

    /** CA-ready Purchase GST Register export rows. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPurchaseRegister(LocalDate from, LocalDate to) {
        featureFlagService.assertEnabled(FeatureFlagService.P2P_PROCUREMENT);
        return billRepository.findAllByOrderByBillDateDesc().stream()
                .filter(b -> (from == null || !b.getBillDate().isBefore(from)) && (to == null || !b.getBillDate().isAfter(to)))
                .map(b -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("billRef", b.getBillRef());
                    row.put("supplierBillNo", b.getSupplierBillNo());
                    row.put("billDate", b.getBillDate());
                    row.put("vendorName", b.getVendor() != null ? b.getVendor().getVendorName() : "");
                    row.put("vendorGstin", b.getVendor() != null ? b.getVendor().getGstNumber() : "");
                    row.put("taxableValue", b.getTaxableValue());
                    row.put("cgst", b.getCgstAmount());
                    row.put("sgst", b.getSgstAmount());
                    row.put("igst", b.getIgstAmount());
                    row.put("totalAmount", b.getTotalAmount());
                    row.put("matchStatus", b.getMatchStatus());
                    return row;
                })
                .collect(Collectors.toList());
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
}
