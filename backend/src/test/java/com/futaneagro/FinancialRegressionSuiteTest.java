package com.futaneagro;

import com.futaneagro.entity.Sales;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Financial Regression Suite on a hand-checkable dataset (Part 8).
 * Verifies GST split (9% CGST + 9% SGST), grand total, and remaining balance invariants.
 */
class FinancialRegressionSuiteTest {

    @Test
    void handCheckableSale_unpaid_exactGstSplitAndTotal() {
        // 10 crates * 100.00 = 1000.00 subtotal; 9% CGST = 90.00; 9% SGST = 90.00; Total = 1180.00
        Sales sale = new Sales();
        sale.setQuantity(10);
        sale.setRate(new BigDecimal("100.00"));
        sale.setPaid(BigDecimal.ZERO);

        sale.calculateTotals();

        assertEquals(0, new BigDecimal("90.00").compareTo(sale.getCgst()));
        assertEquals(0, new BigDecimal("90.00").compareTo(sale.getSgst()));
        assertEquals(0, new BigDecimal("1180.00").compareTo(sale.getTotalAmount()));
        assertEquals(0, new BigDecimal("1180.00").compareTo(sale.getRemaining()));
    }

    @Test
    void handCheckableSale_partialPayment_exactRemainingBalance() {
        // 25 crates * 240.00 = 6000.00 subtotal; 9% CGST = 540.00; 9% SGST = 540.00; Total = 7080.00; Paid = 2500.00 -> Remaining = 4580.00
        Sales sale = new Sales();
        sale.setQuantity(25);
        sale.setRate(new BigDecimal("240.00"));
        sale.setPaid(new BigDecimal("2500.00"));

        sale.calculateTotals();

        assertEquals(0, new BigDecimal("540.00").compareTo(sale.getCgst()));
        assertEquals(0, new BigDecimal("540.00").compareTo(sale.getSgst()));
        assertEquals(0, new BigDecimal("7080.00").compareTo(sale.getTotalAmount()));
        assertEquals(0, new BigDecimal("4580.00").compareTo(sale.getRemaining()));
    }

    @Test
    void handCheckableSale_fractionalRate_roundsHalfUpToTwoDecimals() {
        // 3 crates * 111.11 = 333.33 subtotal; 9% = 29.9997 -> 30.00 each; Total = 393.33
        Sales sale = new Sales();
        sale.setQuantity(3);
        sale.setRate(new BigDecimal("111.11"));
        sale.setPaid(new BigDecimal("393.33"));

        sale.calculateTotals();

        assertEquals(0, new BigDecimal("30.00").compareTo(sale.getCgst()));
        assertEquals(0, new BigDecimal("30.00").compareTo(sale.getSgst()));
        assertEquals(0, new BigDecimal("393.33").compareTo(sale.getTotalAmount()));
        assertEquals(0, BigDecimal.ZERO.compareTo(sale.getRemaining()));
    }
}
