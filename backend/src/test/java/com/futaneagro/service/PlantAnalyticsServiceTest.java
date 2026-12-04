package com.futaneagro.service;

import com.futaneagro.entity.*;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Hand-checkable dataset verification for Truthfulness Audit metrics:
 * burn rate, depletion (< 1 day / No usage data), OEE (A x P x Q & missing inputs),
 * shift/crate percentage shares, and outstanding receivables.
 */
class PlantAnalyticsServiceTest {

    private final PlantAnalyticsService service = new PlantAnalyticsService();

    @Test
    void testHandCheckableDataset_BurnRate_Oee_Shares_Receivables() {
        LocalDate today = LocalDate.of(2026, 9, 4);
        LocalDate start = LocalDate.of(2026, 9, 1);

        // 1. Raw Materials:
        //    HDPE: 1000 kg purchased, 300 consumed + 60 wasted in 30d -> 640 avail, 12.0 kg/day, 53.3 days
        //    PP:   15 kg purchased, 300 consumed in 30d -> wait: let's use 305 kg purchased, 300 consumed -> 5 avail, 10.0 kg/day -> 0.5 days -> "< 1 day (~12h)"
        //    MB:   50 kg purchased, 0 consumed -> "No usage data"
        RawMaterial rmHdpe = new RawMaterial();
        rmHdpe.setDate(start);
        rmHdpe.setMaterialName("HDPE");
        rmHdpe.setWeight(BigDecimal.valueOf(1000));
        rmHdpe.setRate(BigDecimal.valueOf(90));
        rmHdpe.calculateAmount();

        RawMaterial rmPp = new RawMaterial();
        rmPp.setDate(start);
        rmPp.setMaterialName("PP");
        rmPp.setWeight(BigDecimal.valueOf(305));
        rmPp.setRate(BigDecimal.valueOf(95));
        rmPp.calculateAmount();

        RawMaterial rmMb = new RawMaterial();
        rmMb.setDate(start);
        rmMb.setMaterialName("Masterbatch");
        rmMb.setWeight(BigDecimal.valueOf(50));
        rmMb.setRate(BigDecimal.valueOf(200));
        rmMb.calculateAmount();

        List<StockMovement> movements = Arrays.asList(
                movement(today, "HDPE", "PRODUCTION_CONSUME", 300),
                movement(today, "HDPE", "WASTAGE", 60),
                movement(today, "PP", "PRODUCTION_CONSUME", 300)
        );

        // 2. Machines: 2 Moulding (450 + 600 = 1050/hr) + 1 Generator (AUXILIARY_UTILITY, excluded)
        MachineMaster m1 = new MachineMaster();
        m1.setMachineName("Press 1");
        m1.setAssetType("MOULDING_MACHINE");
        m1.setCapacityPerHour(450);
        m1.setStatus("Running");

        MachineMaster m2 = new MachineMaster();
        m2.setMachineName("Press 2");
        m2.setAssetType("MOULDING_MACHINE");
        m2.setCapacityPerHour(600);
        m2.setStatus("Running");

        MachineMaster gen = new MachineMaster();
        gen.setMachineName("Diesel Generator");
        gen.setAssetType("AUXILIARY_UTILITY");
        gen.setCapacityPerHour(null);
        gen.setStatus("Running");

        // 3. Breakdown: 60 minutes downtime
        MachineBreakdown bd = new MachineBreakdown();
        bd.setDate(today);
        bd.setMachine(m1);
        bd.setDowntime(60);

        // 4. Production (only 1 shift: Morning Shift, 1 day):
        //    Apple: 4410 total, 4200 good; Mango: 2205 total, 2150 good -> Total 6615, Good 6350
        Ppd p1 = new Ppd();
        p1.setDate(today);
        p1.setCrateType("Apple Crates");
        p1.setShift("Morning Shift");
        p1.setTotalProduction(4410);
        p1.setSuccessful(4200);
        p1.setRejected(210);

        Ppd p2 = new Ppd();
        p2.setDate(today);
        p2.setCrateType("Mango Crates");
        p2.setShift("Morning Shift");
        p2.setTotalProduction(2205);
        p2.setSuccessful(2150);
        p2.setRejected(55);

        // 5. Sales: 10000 + 5000 remaining = 15000 outstanding
        Sales s1 = new Sales();
        s1.setDate(today);
        s1.setTotalAmount(BigDecimal.valueOf(25000));
        s1.setPaid(BigDecimal.valueOf(15000));
        s1.setRemaining(BigDecimal.valueOf(10000));

        Sales s2 = new Sales();
        s2.setDate(today);
        s2.setTotalAmount(BigDecimal.valueOf(5000));
        s2.setPaid(BigDecimal.ZERO);
        s2.setRemaining(BigDecimal.valueOf(5000));

        List<Settings> settings = Arrays.asList(
                new Settings("shift_hours_per_day", "8"),
                new Settings("target_monthly_crates", "10000"),
                new Settings("warehouse_capacity_crates", "50000"),
                new Settings("safety_stock_hdpe_kg", "500")
        );

        Map<String, Object> summary = service.computeTruthSummary(
                start, today,
                Arrays.asList(p1, p2),
                Arrays.asList(s1, s2),
                Collections.emptyList(),
                Collections.emptyList(),
                Collections.emptyList(),
                Arrays.asList(rmHdpe, rmPp, rmMb),
                movements,
                Collections.emptyList(),
                Arrays.asList(m1, m2, gen),
                List.of(bd),
                Collections.emptyList(),
                Collections.emptyList(),
                10L,
                settings
        );

        // Verify Machine Fleet (Generator excluded from moulding counts)
        @SuppressWarnings("unchecked")
        Map<String, Object> machines = (Map<String, Object>) summary.get("machines");
        assertEquals(3, machines.get("totalAssets"));
        assertEquals(2, machines.get("mouldingTotal"));
        assertEquals(2L, machines.get("mouldingOnline"));
        assertEquals(1050, machines.get("fleetCapacityPerHour"));

        // Verify OEE: A = 420/480 = 87.5%, P = 6615/(7*1050) = 90.0%, Q = 6350/6615 = 95.99% -> OEE = 75.60%
        @SuppressWarnings("unchecked")
        Map<String, Object> oee = (Map<String, Object>) summary.get("oee");
        assertEquals(true, oee.get("computable"));
        assertEquals(87.5, (Double) oee.get("availabilityPct"), 0.01);
        assertEquals(90.0, (Double) oee.get("performancePct"), 0.01);
        assertEquals(95.99, (Double) oee.get("qualityPct"), 0.02);
        assertEquals(75.60, (Double) oee.get("oeePct"), 0.05);

        // Verify Shift Split (only 1 shift has data -> 1 row at 100%)
        @SuppressWarnings("unchecked")
        Map<String, Object> prod = (Map<String, Object>) summary.get("production");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> shifts = (List<Map<String, Object>>) prod.get("shiftSplit");
        assertEquals(1, shifts.size());
        assertEquals("Morning Shift", shifts.get(0).get("shift"));
        assertEquals(100.0, (Double) shifts.get(0).get("sharePct"), 0.01);

        // Verify Crate Split (4200/6350 = 66.1%, 2150/6350 = 33.9%)
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> crates = (List<Map<String, Object>>) prod.get("crateSplit");
        assertEquals(2, crates.size());
        assertEquals(66.1, (Double) crates.get(0).get("sharePct"), 0.1);
        assertEquals(33.9, (Double) crates.get(1).get("sharePct"), 0.1);

        // Verify Burn Rate & Depletion labels
        @SuppressWarnings("unchecked")
        Map<String, Object> rmSummary = (Map<String, Object>) summary.get("rawMaterials");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> materials = (List<Map<String, Object>>) rmSummary.get("materials");
        Map<String, Object> hdpeRow = materials.stream().filter(m -> "HDPE".equals(m.get("materialName"))).findFirst().orElseThrow();
        assertEquals(12.0, (Double) hdpeRow.get("burnRateKgPerDay"), 0.01);
        assertEquals("53.3 days", hdpeRow.get("depletionLabel"));

        Map<String, Object> ppRow = materials.stream().filter(m -> "PP".equals(m.get("materialName"))).findFirst().orElseThrow();
        assertEquals("< 1 day (~12h)", ppRow.get("depletionLabel"));

        Map<String, Object> mbRow = materials.stream().filter(m -> "Masterbatch".equals(m.get("materialName"))).findFirst().orElseThrow();
        assertEquals("No usage data", mbRow.get("depletionLabel"));

        // Verify Outstanding Receivables
        @SuppressWarnings("unchecked")
        Map<String, Object> fin = (Map<String, Object>) summary.get("financials");
        assertEquals(0, BigDecimal.valueOf(15000).compareTo((BigDecimal) fin.get("outstandingReceivables")));
    }

    @Test
    void testOeeMissingInputs_ReturnsCannotComputeInsteadOf948() {
        Map<String, Object> oee = service.computeOee(
                Collections.emptyList(),
                Collections.emptyList(),
                Collections.emptyList(),
                null
        );
        assertEquals(false, oee.get("computable"));
        assertNull(oee.get("oeePct"));
        assertTrue(String.valueOf(oee.get("message")).contains("OEE cannot be computed"));
    }

    private StockMovement movement(LocalDate date, String mat, String reason, double qty) {
        StockMovement m = new StockMovement();
        m.setDate(date);
        m.setMaterialName(mat);
        m.setMovementType("OUTBOUND");
        m.setReasonCode(reason);
        m.setQtyKg(BigDecimal.valueOf(qty));
        return m;
    }
}
