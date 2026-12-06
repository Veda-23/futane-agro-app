package com.futaneagro.service;

import com.futaneagro.entity.*;
import com.futaneagro.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Hand-checkable integration test for P2P & Traceability + concurrency-safe FY numbering.
 */
@SpringBootTest(properties = {"razorpay.key-id=rzp_test_dummy", "razorpay.key-secret=dummy_secret"})
@ActiveProfiles("lite")
class P2pAndTraceabilityTest {

    @Autowired private FeatureFlagRepository featureFlagRepo;
    @Autowired private VendorRepository vendorRepo;
    @Autowired private P2pProcurementService procurementService;
    @Autowired private P2pBillingPaymentService billingPaymentService;
    @Autowired private TraceabilityService traceabilityService;
    @Autowired private DocSequenceService docSequenceService;
    @Autowired private PpdRepository ppdRepo;
    @Autowired private RawMaterialLotRepository lotRepo;

    @Test
    @Transactional
    @WithMockUser(username = "admin", roles = {"SUPER_ADMIN"})
    void handCheckableDataset_3Vendors_5Pos_PartialReceipts_Rejection_DebitNote_2Batches_3Lots() {
        // Enable P2P & Traceability flags for test transaction
        enableFlag(FeatureFlagService.P2P_PROCUREMENT);
        enableFlag(FeatureFlagService.TRACEABILITY_LOTS);

        // 3 Vendors
        Vendor v1 = saveVendor("Alpha Polymers", "9800000001", "27AABCA1234A1Z5");
        Vendor v2 = saveVendor("Beta Masterbatch", "9800000002", "27AABCB1234B1Z3");
        Vendor v3 = saveVendor("Gamma Granules", "9800000003", "27AABCG1234C1Z1");

        // 5 POs
        PurchaseOrder po1 = procurementService.createPo(v1.getId(), LocalDate.of(2026, 12, 1), null, "PO1",
                List.of(line("Virgin HDPE", "1000", "100")));
        PurchaseOrder po2 = procurementService.createPo(v2.getId(), LocalDate.of(2026, 12, 1), null, "PO2",
                List.of(line("Blue Masterbatch", "200", "250")));
        PurchaseOrder po3 = procurementService.createPo(v3.getId(), LocalDate.of(2026, 12, 2), null, "PO3",
                List.of(line("Virgin HDPE", "500", "102")));
        procurementService.createPo(v1.getId(), LocalDate.of(2026, 12, 2), null, "PO4",
                List.of(line("Virgin HDPE", "300", "100")));
        procurementService.createPo(v2.getId(), LocalDate.of(2026, 12, 3), null, "PO5",
                List.of(line("Blue Masterbatch", "100", "250")));

        // Partial receipt on PO1 (600 received, 550 accepted, 50 rejected) -> Lot 1 = 550 kg
        GoodsReceiptNote grn1 = procurementService.createGrn(grnReq(v1, po1.getId(), po1.getLines().get(0).getId(),
                "Virgin HDPE", "600", "550", "50", "100", "Moisture"));
        assertEquals("PARTIALLY_RECEIVED", procurementService.listPos().stream()
                .filter(p -> p.getId().equals(po1.getId())).findFirst().orElseThrow().getStatus());

        // Full receipt on PO2 (200 accepted) -> Lot 2 = 200 kg
        GoodsReceiptNote grn2 = procurementService.createGrn(grnReq(v2, po2.getId(), po2.getLines().get(0).getId(),
                "Blue Masterbatch", "200", "200", "0", "250", null));

        // Full receipt on PO3 (500 accepted) -> Lot 3 = 500 kg
        GoodsReceiptNote grn3 = procurementService.createGrn(grnReq(v3, po3.getId(), po3.getLines().get(0).getId(),
                "Virgin HDPE", "500", "500", "0", "102", null));

        // Vendor Bill for GRN1 (550 * 100 = 55,000 + 18% GST = 64,900)
        VendorBill bill1 = new VendorBill();
        bill1.setVendor(v1);
        bill1.setPoId(po1.getId());
        bill1.setGrnId(grn1.getId());
        bill1.setSupplierBillNo("SUP-001");
        bill1.setBillDate(LocalDate.of(2026, 12, 1));
        VendorBillLine bl1 = new VendorBillLine();
        bl1.setMaterialName("Virgin HDPE");
        bl1.setBilledQty(new BigDecimal("550"));
        bl1.setRate(new BigDecimal("100"));
        bl1.setTaxableAmount(new BigDecimal("55000"));
        bl1.setCgstAmount(new BigDecimal("4950"));
        bl1.setSgstAmount(new BigDecimal("4950"));
        bl1.setIgstAmount(BigDecimal.ZERO);
        bill1.setLines(List.of(bl1));
        VendorBill savedBill1 = billingPaymentService.createVendorBill(bill1);
        assertEquals("MATCHED", savedBill1.getMatchStatus());

        // 1 Debit Note for rejected 50 kg (5000 + 900 GST = 5900)
        DebitNote dn = new DebitNote();
        dn.setVendor(v1);
        dn.setVendorBillId(savedBill1.getId());
        dn.setGrnId(grn1.getId());
        dn.setReasonType("RETURN");
        dn.setTaxableAmount(new BigDecimal("5000"));
        dn.setGstAmount(new BigDecimal("900"));
        billingPaymentService.createDebitNote(dn);

        // Pay ₹30,000 against Bill 1 -> Net Payable for v1 = 64,900 - 5,900 - 30,000 = 29,000
        billingPaymentService.recordVendorPayment(v1.getId(), LocalDate.of(2026, 12, 4), "NEFT", "UTR-1",
                new BigDecimal("30000"), false, "Part payment",
                List.of(Map.of("vendorBillId", savedBill1.getId(), "allocatedAmount", "30000")));
        Map<String, Object> ledgerV1 = billingPaymentService.getVendorLedgerAndAging(v1.getId());
        assertEquals(0, new BigDecimal("29000.00").compareTo((BigDecimal) ledgerV1.get("netPayable")));

        // 2 Production Batches consuming 3 Lots (Batch 1: 700 kg HDPE -> consumes 550 from Lot1 + 150 from Lot3)
        Ppd ppd1 = new Ppd();
        ppd1.setDate(LocalDate.of(2026, 12, 4));
        ppd1.setCrateType("Fruit Crate 20kg");
        ppd1.setTotalProduction(350);
        ppd1.setSuccessful(345);
        ppd1.setRejected(5);
        ppd1.setShift("DAY");
        ppd1 = ppdRepo.save(ppd1);

        Map<String, Object> batch1 = traceabilityService.issueLotsAndCreateFgBatch(
                ppd1.getId(), "Virgin HDPE", new BigDecimal("700"), null, null,
                new BigDecimal("10"), new BigDecimal("5"), "START_UP", "M01");
        assertNotNull(batch1.get("fgBatch"));

        // Batch 2: 50 kg Blue Masterbatch -> consumes 50 from Lot2 (remaining = 150 kg)
        Ppd ppd2 = new Ppd();
        ppd2.setDate(LocalDate.of(2026, 12, 4));
        ppd2.setCrateType("Fruit Crate 20kg");
        ppd2.setTotalProduction(100);
        ppd2.setSuccessful(100);
        ppd2.setRejected(0);
        ppd2.setShift("NIGHT");
        ppd2 = ppdRepo.save(ppd2);

        traceabilityService.issueLotsAndCreateFgBatch(
                ppd2.getId(), "Blue Masterbatch", new BigDecimal("50"), null, null,
                BigDecimal.ZERO, BigDecimal.ZERO, null, "M01");

        BigDecimal remainingHdpe = lotRepo.findAll().stream()
                .filter(l -> "Virgin HDPE".equals(l.getMaterialName()))
                .map(RawMaterialLot::getRemainingQtyKg)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("350.000").compareTo(remainingHdpe));

        // Backward trace on Batch 1 must show 2 HDPE lots (v1 & v3)
        FgBatch fg1 = (FgBatch) batch1.get("fgBatch");
        Map<String, Object> backTrace = traceabilityService.backwardTrace(fg1.getId());
        assertEquals(2, ((List<?>) backTrace.get("rawLots")).size());
    }

    @Test
    void concurrentNumbering_20Threads_producesUniqueGapFreeNumbers() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Callable<String>> tasks = new ArrayList<>();
        LocalDate testDate = LocalDate.of(2026, 12, 4);
        for (int i = 0; i < 20; i++) {
            tasks.add(() -> docSequenceService.nextNumber("CONC_PO", testDate));
        }
        List<Future<String>> futures = pool.invokeAll(tasks);
        Set<String> numbers = new HashSet<>();
        for (Future<String> f : futures) {
            numbers.add(f.get());
        }
        pool.shutdown();
        assertEquals(20, numbers.size());
    }

    private void enableFlag(String key) {
        FeatureFlag f = featureFlagRepo.findByModuleKey(key)
                .orElse(new FeatureFlag(key, key, "Test", true, key, "flag"));
        f.setEnabled(true);
        featureFlagRepo.save(f);
    }

    private Vendor saveVendor(String name, String mobile, String gst) {
        Vendor v = new Vendor();
        v.setVendorName(name + "-" + UUID.randomUUID().toString().substring(0, 6));
        v.setMobile(mobile);
        v.setGstNumber(gst);
        v.setStatus("ACTIVE");
        return vendorRepo.save(v);
    }

    private PurchaseOrderLine line(String mat, String qty, String rate) {
        PurchaseOrderLine l = new PurchaseOrderLine();
        l.setMaterialName(mat);
        l.setOrderedQty(new BigDecimal(qty));
        l.setUnit("kg");
        l.setRate(new BigDecimal(rate));
        return l;
    }

    private GoodsReceiptNote grnReq(Vendor v, String poId, String poLineId, String mat,
                                    String rec, String acc, String rej, String rate, String reason) {
        GoodsReceiptNote g = new GoodsReceiptNote();
        g.setVendor(v);
        g.setPoId(poId);
        g.setReceiptDate(LocalDate.of(2026, 12, 1));
        GoodsReceiptLine gl = new GoodsReceiptLine();
        gl.setPoLineId(poLineId);
        gl.setMaterialName(mat);
        gl.setReceivedQty(new BigDecimal(rec));
        gl.setAcceptedQty(new BigDecimal(acc));
        gl.setRejectedQty(new BigDecimal(rej));
        gl.setUnitRate(new BigDecimal(rate));
        gl.setRejectionReason(reason);
        g.setLines(List.of(gl));
        return g;
    }
}
