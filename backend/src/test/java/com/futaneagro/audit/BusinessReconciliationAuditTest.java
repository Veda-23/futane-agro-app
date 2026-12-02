package com.futaneagro.audit;

import com.futaneagro.controller.SalesController;
import com.futaneagro.entity.*;
import com.futaneagro.repository.*;
import com.futaneagro.service.TallyExportService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Hand-Checkable Business Reconciliation & Financial Audit Integration Tests.
 * Tests a deterministic dataset (10 sales/invoices, 15 payments, 5 stock movements)
 * plus 20-thread parallel invoice creation uniqueness.
 */
@SpringBootTest
@ActiveProfiles("lite")
class BusinessReconciliationAuditTest {

    @Autowired private SalesController salesController;
    @Autowired private PartyRepository partyRepository;
    @Autowired private SalesRepository salesRepository;
    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private PaymentCollectionRepository paymentRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private BankTransactionRepository bankRepository;
    @Autowired private TallyExportService tallyExportService;

    @Test
    @Transactional
    @WithMockUser(username = "audit_admin", roles = {"SUPER_ADMIN"})
    void handCheckableDataset_reconcilesSalesInvoicesPaymentsInventoryAndTally() throws Exception {
        // 1. Setup hand-checkable party (Maharashtra - Intra-state)
        long suffix = System.currentTimeMillis() % 1000000000L;
        Party party = new Party();
        party.setPartyName("Audit HandCheck Agro " + suffix);
        party.setPartyContact(String.format("9%09d", suffix));
        party.setState("Maharashtra");
        party.setGstNumber("27AAACA1234A1Z5");
        party = partyRepository.save(party);

        // 2. Setup 5 stock movements (opening + produced - sold)
        Inventory inv = new Inventory();
        inv.setCrateType("Audit 20kg Crate");
        inv.setMaterialType("Virgin HDPE");
        inv.setOpeningStock(100);
        inv.setProducedStock(50);
        inv.setSoldStock(0);
        inv = inventoryRepository.save(inv);
        assertEquals(150, inv.getCurrentStock());

        // 3. Create 10 sales/invoices: qty=10, rate=100.00, HSN 3923 @ 18% GST
        // Hand calculation per invoice: taxable = 1000.00, CGST = 90.00, SGST = 90.00, total = 1180.00
        // 10 invoices * 1180.00 = 11800.00 total sales, 100 crates sold
        List<Sales> createdSales = new ArrayList<>();
        List<String> invoiceNos = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            Sales s = new Sales();
            s.setParty(party);
            s.setDate(LocalDate.now());
            s.setCrateType("Audit 20kg Crate");
            s.setCrateMaterial("Virgin HDPE");
            s.setQuantity(10);
            s.setRate(new BigDecimal("100.00"));
            Sales saved = salesController.createSale(s);
            createdSales.add(saved);

            assertEquals(0, new BigDecimal("90.00").compareTo(saved.getCgst()));
            assertEquals(0, new BigDecimal("90.00").compareTo(saved.getSgst()));
            assertEquals(0, new BigDecimal("1180.00").compareTo(saved.getTotalAmount()));
            assertEquals(0, new BigDecimal("1180.00").compareTo(saved.getRemaining()));

            String expectedInvNo = "INV-" + LocalDate.now().toString().replace("-", "") + "-" + saved.getId();
            Invoice invEntity = invoiceRepository.findByInvoiceNo(expectedInvNo).orElseThrow();
            invoiceNos.add(invEntity.getInvoiceNo());
        }

        // Verify Inventory: 100 + 50 - 100 = 50
        Inventory afterSalesInv = inventoryRepository.findByCrateTypeAndMaterialType("Audit 20kg Crate", "Virgin HDPE").orElseThrow();
        assertEquals(50, afterSalesInv.getCurrentStock());

        // 4. Create 15 payments:
        //    - 10 invoice-linked payments of 500.00 each = 5000.00
        //    - 3 invoice-linked payments of 680.00 each (settling first 3 invoices to 1180.00) = 2040.00
        //    - 2 "General payment (No Invoice)" of 1000.00 each = 2000.00
        //    Total payments = 9040.00; Remaining across 10 sales = 11800 - 7040 = 4760.00
        List<PaymentCollection> createdPayments = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            PaymentCollection p = new PaymentCollection();
            p.setParty(party);
            p.setInvoiceNo(invoiceNos.get(i));
            p.setAmountReceived(new BigDecimal("500.00"));
            p.setPaymentMode("NEFT");
            p.setPaymentDate(LocalDate.now());
            createdPayments.add(salesController.createPayment(p));
        }
        for (int i = 0; i < 3; i++) {
            PaymentCollection p = new PaymentCollection();
            p.setParty(party);
            p.setInvoiceNo(invoiceNos.get(i));
            p.setAmountReceived(new BigDecimal("680.00"));
            p.setPaymentMode("UPI");
            p.setPaymentDate(LocalDate.now());
            createdPayments.add(salesController.createPayment(p));
        }
        for (int i = 0; i < 2; i++) {
            PaymentCollection p = new PaymentCollection();
            p.setParty(party);
            p.setInvoiceNo(null); // General payment (No Invoice)
            p.setAmountReceived(new BigDecimal("1000.00"));
            p.setPaymentMode("Cash");
            p.setPaymentDate(LocalDate.now());
            createdPayments.add(salesController.createPayment(p));
        }

        // Verify overpayment is blocked
        PaymentCollection overpay = new PaymentCollection();
        overpay.setParty(party);
        overpay.setInvoiceNo(invoiceNos.get(0)); // already fully paid (1180.00)
        overpay.setAmountReceived(new BigDecimal("1.00"));
        assertThrows(IllegalArgumentException.class, () -> salesController.createPayment(overpay));

        // Verify sales paid/remaining after 13 linked payments
        BigDecimal sumRemaining = createdSales.stream()
                .map(s -> salesRepository.findById(s.getId()).orElseThrow().getRemaining())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("4760.00").compareTo(sumRemaining));

        // Verify deleting a payment reverts sale.paid and sale.remaining
        salesController.deletePayment(createdPayments.get(0).getId()); // -500.00 from invoice 0
        Sales revertedSale0 = salesRepository.findById(createdSales.get(0).getId()).orElseThrow();
        assertEquals(0, new BigDecimal("680.00").compareTo(revertedSale0.getPaid()));
        assertEquals(0, new BigDecimal("500.00").compareTo(revertedSale0.getRemaining()));

        // 5. Verify Tally XML parses cleanly as valid XML
        String xml = tallyExportService.generateTallySalesXml(createdSales);
        assertDoesNotThrow(() -> DocumentBuilderFactory.newInstance().newDocumentBuilder()
                .parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8))));
        assertTrue(xml.contains("1180.00"));
    }

    @Test
    void concurrentInvoiceCreation_20ParallelThreads_mustProduceUniqueInvoiceNumbers() throws Exception {
        long cSuffix = (System.currentTimeMillis() + 12345L) % 1000000000L;
        Party concParty = new Party();
        concParty.setPartyName("Concurrent Audit Party " + cSuffix);
        concParty.setPartyContact(String.format("8%09d", cSuffix));
        concParty.setState("Maharashtra");
        final Party savedConcParty = partyRepository.save(concParty);

        final String concCrateType = "Concurrent Test Crate " + cSuffix;
        Inventory concInv = new Inventory();
        concInv.setCrateType(concCrateType);
        concInv.setMaterialType("Virgin HDPE");
        concInv.setOpeningStock(500);
        concInv.setProducedStock(0);
        concInv.setSoldStock(0);
        inventoryRepository.save(concInv);

        ExecutorService pool = Executors.newFixedThreadPool(10);
        List<Callable<String[]>> tasks = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            tasks.add(() -> {
                SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken("audit_worker", null,
                        Collections.singletonList(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN")))
                );
                try {
                    Sales s = new Sales();
                    s.setParty(savedConcParty);
                    s.setDate(LocalDate.now());
                    s.setCrateType(concCrateType);
                    s.setCrateMaterial("Virgin HDPE");
                    s.setQuantity(5);
                    s.setRate(new BigDecimal("200.00"));
                    Sales saved = salesController.createSale(s);
                    String expectedInvNo = "INV-" + LocalDate.now().toString().replace("-", "") + "-" + saved.getId();
                    String invNo = invoiceRepository.findByInvoiceNo(expectedInvNo).map(Invoice::getInvoiceNo).orElse(null);
                    return new String[]{ saved.getId(), invNo };
                } finally {
                    SecurityContextHolder.clearContext();
                }
            });
        }
        List<Future<String[]>> futures = pool.invokeAll(tasks);
        pool.shutdown();
        Set<String> uniqueNos = new HashSet<>();
        List<String> createdSaleIds = new ArrayList<>();
        for (Future<String[]> f : futures) {
            String[] pair = f.get();
            assertNotNull(pair[1]);
            createdSaleIds.add(pair[0]);
            uniqueNos.add(pair[1]);
        }
        assertEquals(20, uniqueNos.size(), "All 20 parallel invoice numbers must be unique");

        // Cleanup test records
        for (String saleId : createdSaleIds) {
            String expectedInvNo = "INV-" + LocalDate.now().toString().replace("-", "") + "-" + saleId;
            invoiceRepository.findByInvoiceNo(expectedInvNo).ifPresent(inv -> invoiceRepository.delete(inv));
            salesRepository.findById(saleId).ifPresent(s -> salesRepository.delete(s));
        }
        inventoryRepository.findByCrateTypeAndMaterialType(concCrateType, "Virgin HDPE")
                .ifPresent(inv -> inventoryRepository.delete(inv));
        partyRepository.deleteById(savedConcParty.getId());
    }
}
