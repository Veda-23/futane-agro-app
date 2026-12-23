package com.futaneagro.service;

import com.futaneagro.entity.*;
import com.futaneagro.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * <h1>PlantAnalyticsService — Canonical Truthfulness Engine</h1>
 * <p>
 * Single source of truth for Dashboard, Analytics/BI, Reports, Inventory Forecast,
 * Raw Materials Reconciliation, and Machines OEE/Capacity.
 * Zero hardcoded fake KPIs: returns {@code null} / {@code "Not set"} / {@code "No usage data"} /
 * {@code "OEE cannot be computed (missing inputs)"} whenever required inputs are missing.
 * </p>
 */
@Service
public class PlantAnalyticsService {

    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("d MMM yyyy");

    @Autowired(required = false) private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    @Autowired(required = false) private PpdRepository ppdRepository;
    @Autowired(required = false) private SalesRepository salesRepository;
    @Autowired(required = false) private PaymentCollectionRepository paymentRepository;
    @Autowired(required = false) private ExpenseRepository expenseRepository;
    @Autowired(required = false) private InventoryRepository inventoryRepository;
    @Autowired(required = false) private RawMaterialRepository rawMaterialRepository;
    @Autowired(required = false) private StockMovementRepository stockMovementRepository;
    @Autowired(required = false) private BomRepository bomRepository;
    @Autowired(required = false) private MachineMasterRepository machineRepository;
    @Autowired(required = false) private MachineBreakdownRepository breakdownRepository;
    @Autowired(required = false) private TransportRepository transportRepository;
    @Autowired(required = false) private EmployeeSalaryRepository salaryRepository;
    @Autowired(required = false) private EmployeeRepository employeeRepository;
    @Autowired(required = false) private SettingsRepository settingsRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> buildTruthSummary(LocalDate fromDate, LocalDate toDate) {
        LocalDate end = toDate != null ? toDate : LocalDate.now();
        LocalDate start = fromDate != null ? fromDate : end.withDayOfMonth(1);
        if (start.isAfter(end)) {
            LocalDate tmp = start;
            start = end;
            end = tmp;
        }

        if (jdbcTemplate != null) {
            return buildTruthSummaryViaSql(start, end);
        }

        List<Ppd> allPpd = ppdRepository != null ? ppdRepository.findAll() : Collections.emptyList();
        List<Sales> allSales = salesRepository != null ? salesRepository.findAll() : Collections.emptyList();
        List<PaymentCollection> allPayments = paymentRepository != null ? paymentRepository.findAll() : Collections.emptyList();
        List<Expense> allExpenses = expenseRepository != null ? expenseRepository.findAll() : Collections.emptyList();
        List<Inventory> allInventory = inventoryRepository != null ? inventoryRepository.findAll() : Collections.emptyList();
        List<RawMaterial> allRawMaterials = rawMaterialRepository != null ? rawMaterialRepository.findAll() : Collections.emptyList();
        List<StockMovement> allMovements = stockMovementRepository != null ? stockMovementRepository.findAll() : Collections.emptyList();
        List<BomItem> allBom = bomRepository != null ? bomRepository.findAll() : Collections.emptyList();
        List<MachineMaster> allMachines = machineRepository != null ? machineRepository.findAll() : Collections.emptyList();
        List<MachineBreakdown> allBreakdowns = breakdownRepository != null ? breakdownRepository.findAll() : Collections.emptyList();
        List<Transport> allTransports = transportRepository != null ? transportRepository.findAll() : Collections.emptyList();
        List<EmployeeSalary> allSalaries = salaryRepository != null ? salaryRepository.findAll() : Collections.emptyList();
        long employeeCount = employeeRepository != null ? employeeRepository.count() : 0L;
        List<Settings> allSettings = settingsRepository != null ? settingsRepository.findAll() : Collections.emptyList();

        return computeTruthSummary(
                start, end,
                allPpd, allSales, allPayments, allExpenses,
                allInventory, allRawMaterials, allMovements, allBom,
                allMachines, allBreakdowns, allTransports, allSalaries,
                employeeCount, allSettings
        );
    }

    private Map<String, Object> buildTruthSummaryViaSql(LocalDate start, LocalDate end) {
        List<Settings> allSettings = settingsRepository != null ? settingsRepository.findAll() : Collections.emptyList();
        Map<String, String> cfg = new HashMap<>();
        for (Settings s : allSettings) {
            if (s.getConfigKey() != null && s.getConfigValue() != null) {
                cfg.put(s.getConfigKey(), s.getConfigValue().trim());
            }
        }

        Map<String, Object> period = new LinkedHashMap<>();
        period.put("fromDate", start.toString());
        period.put("toDate", end.toString());
        period.put("label", start.format(LABEL_FMT) + " - " + end.format(LABEL_FMT));
        period.put("days", ChronoUnit.DAYS.between(start, end) + 1);

        Map<String, Object> targets = extractTargets(cfg);
        Double shiftHoursPerDay = parseNullableDouble(cfg.get("shift_hours_per_day"));
        Double safetyStockHdpeKg = parseNullableDouble(cfg.get("safety_stock_hdpe_kg"));
        Integer warehouseCapacityCrates = parseNullableInt(cfg.get("warehouse_capacity_crates"));
        Integer monthlyTargetCrates = parseNullableInt(cfg.get("target_monthly_crates"));

        // Single-roundtrip SQL Financial, PPD, and Inventory Aggregations (eliminates 9 WAN roundtrips)
        Map<String, Object> finAndProd = jdbcTemplate.queryForMap(
                "SELECT " +
                "(SELECT COALESCE(SUM(total_amount), 0) FROM t_sal_sales WHERE is_active = true AND is_deleted = false) AS total_all_sales, " +
                "(SELECT COALESCE(SUM(remaining), 0) FROM t_sal_sales WHERE is_active = true AND is_deleted = false) AS total_outstanding, " +
                "(SELECT COALESCE(SUM(total_amount), 0) FROM t_sal_sales WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS period_sales, " +
                "(SELECT COALESCE(SUM(amount_received), 0) FROM t_fin_payment WHERE is_active = true AND is_deleted = false) AS total_all_collected, " +
                "(SELECT COALESCE(SUM(amount_received), 0) FROM t_fin_payment WHERE is_active = true AND is_deleted = false AND payment_date BETWEEN ? AND ?) AS period_collected, " +
                "(SELECT COALESCE(SUM(amount), 0) FROM t_fin_expense WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS period_expense, " +
                "(SELECT COALESCE(SUM(amount), 0) FROM t_inv_raw_material WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS period_rm_cost, " +
                "(SELECT COALESCE(SUM(rent), 0) FROM t_log_transport WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS period_transport, " +
                "(SELECT COALESCE(SUM(salary_amount), 0) FROM t_hr_salary WHERE is_active = true AND is_deleted = false AND paid_date BETWEEN ? AND ?) AS period_salary, " +
                "(SELECT COALESCE(SUM(total_production), 0) FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS total_prod, " +
                "(SELECT COALESCE(SUM(successful), 0) FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS good_prod, " +
                "(SELECT COALESCE(SUM(rejected), 0) FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS rej_prod, " +
                "(SELECT COUNT(*) FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS log_cnt, " +
                "(SELECT COUNT(DISTINCT date) FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ?) AS active_days",
                start, end, start, end, start, end, start, end, start, end, start, end,
                start, end, start, end, start, end, start, end, start, end
        );
        BigDecimal totalAllTimeSales = toBd(finAndProd.get("total_all_sales"));
        BigDecimal totalOutstanding = toBd(finAndProd.get("total_outstanding"));
        BigDecimal periodSalesTotal = toBd(finAndProd.get("period_sales"));
        BigDecimal totalAllTimeCollected = toBd(finAndProd.get("total_all_collected"));
        BigDecimal periodCollectedTotal = toBd(finAndProd.get("period_collected"));
        BigDecimal periodOperatingExpense = toBd(finAndProd.get("period_expense"));
        BigDecimal periodRawMaterialCost = toBd(finAndProd.get("period_rm_cost"));
        BigDecimal periodTransportCost = toBd(finAndProd.get("period_transport"));
        BigDecimal periodSalaryCost = toBd(finAndProd.get("period_salary"));

        Map<String, Object> financials = new LinkedHashMap<>();
        financials.put("periodSalesTotal", periodSalesTotal);
        financials.put("periodCollectedTotal", periodCollectedTotal);
        financials.put("totalSalesAllTime", totalAllTimeSales);
        financials.put("totalCollectedAllTime", totalAllTimeCollected);
        financials.put("outstandingReceivables", totalOutstanding);
        financials.put("periodOperatingExpenses", periodOperatingExpense);
        financials.put("periodRawMaterialCost", periodRawMaterialCost);
        financials.put("periodTransportCost", periodTransportCost);
        financials.put("periodSalaryCost", periodSalaryCost);
        BigDecimal totalPeriodCost = periodOperatingExpense.add(periodRawMaterialCost).add(periodTransportCost).add(periodSalaryCost);
        financials.put("periodTotalCost", totalPeriodCost);
        financials.put("periodNetMargin", periodSalesTotal.subtract(totalPeriodCost));

        // Direct SQL Production, Shift Split, Crate Split
        int periodTotalCrates = ((Number) finAndProd.get("total_prod")).intValue();
        int periodGoodCrates = ((Number) finAndProd.get("good_prod")).intValue();
        int periodRejectedCrates = ((Number) finAndProd.get("rej_prod")).intValue();
        int ppdLogCount = ((Number) finAndProd.get("log_cnt")).intValue();
        long activeDays = ((Number) finAndProd.get("active_days")).longValue();

        List<Map<String, Object>> shiftRows = jdbcTemplate.queryForList(
                "SELECT COALESCE(NULLIF(TRIM(shift), ''), 'Unassigned') AS shift_name, COALESCE(SUM(successful), 0) AS crates FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ? GROUP BY shift_name ORDER BY crates DESC",
                start, end);
        List<Map<String, Object>> shiftSplit = new ArrayList<>();
        for (Map<String, Object> r : shiftRows) {
            int c = ((Number) r.get("crates")).intValue();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("shift", r.get("shift_name"));
            row.put("crates", c);
            row.put("sharePct", periodGoodCrates > 0 ? round1(c * 100.0 / periodGoodCrates) : 0.0);
            shiftSplit.add(row);
        }

        List<Map<String, Object>> crateRows = jdbcTemplate.queryForList(
                "SELECT COALESCE(NULLIF(TRIM(crate_type), ''), 'Unspecified') AS crate_name, COALESCE(SUM(successful), 0) AS crates FROM t_prd_ppd WHERE is_active = true AND is_deleted = false AND date BETWEEN ? AND ? GROUP BY crate_name ORDER BY crates DESC",
                start, end);
        List<Map<String, Object>> crateSplit = new ArrayList<>();
        for (Map<String, Object> r : crateRows) {
            int c = ((Number) r.get("crates")).intValue();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("crateType", r.get("crate_name"));
            row.put("crates", c);
            row.put("sharePct", periodGoodCrates > 0 ? round1(c * 100.0 / periodGoodCrates) : 0.0);
            crateSplit.add(row);
        }

        Map<String, Object> production = new LinkedHashMap<>();
        production.put("totalProduced", periodTotalCrates);
        production.put("goodCrates", periodGoodCrates);
        production.put("rejectedCrates", periodRejectedCrates);
        production.put("logCount", ppdLogCount);
        production.put("targetCrates", monthlyTargetCrates);
        production.put("targetAttainmentPct", (monthlyTargetCrates != null && monthlyTargetCrates > 0)
                ? round1(periodGoodCrates * 100.0 / monthlyTargetCrates) : null);
        production.put("shiftSplit", shiftSplit);
        production.put("crateSplit", crateSplit);

        // Machines & Breakdowns (small master tables)
        List<MachineMaster> allMachines = machineRepository != null ? machineRepository.findAll() : Collections.emptyList();
        List<MachineBreakdown> periodBreakdowns = breakdownRepository != null
                ? breakdownRepository.findAll().stream()
                    .filter(b -> b.getDate() != null && !b.getDate().isBefore(start) && !b.getDate().isAfter(end))
                    .collect(Collectors.toList())
                : Collections.emptyList();
        Map<String, Object> machines = computeMachineFleet(allMachines, periodBreakdowns);

        // OEE using SQL aggregates
        Map<String, Object> oee = computeOeeFromAggregates(activeDays, periodTotalCrates, periodGoodCrates, allMachines, periodBreakdowns, shiftHoursPerDay);

        // Raw Material Purchases via SQL GROUP BY + StockMovement
        List<Map<String, Object>> rmRows = jdbcTemplate.queryForList(
                "SELECT material_name, COALESCE(SUM(weight), 0) AS w FROM t_inv_raw_material WHERE is_active = true AND is_deleted = false GROUP BY material_name");
        List<RawMaterial> rmAggList = new ArrayList<>();
        for (Map<String, Object> r : rmRows) {
            RawMaterial rm = new RawMaterial();
            rm.setMaterialName(String.valueOf(r.get("material_name")));
            rm.setWeight(toBd(r.get("w")));
            rmAggList.add(rm);
        }
        List<StockMovement> allMovements = stockMovementRepository != null ? stockMovementRepository.findAll() : Collections.emptyList();
        Map<String, Object> rawMaterialSummary = computeBurnRateAndReconciliation(end, 30, rmAggList, allMovements, safetyStockHdpeKg);

        // Inventory via SQL
        Map<String, Object> invAgg = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(current_stock), 0) AS total_crates, COUNT(*) AS sku_cnt FROM t_inv_inventory WHERE is_active = true AND is_deleted = false");
        int totalFinishedCrates = ((Number) invAgg.get("total_crates")).intValue();
        int skuCount = ((Number) invAgg.get("sku_cnt")).intValue();
        Map<String, Object> inventory = new LinkedHashMap<>();
        inventory.put("totalFinishedCrates", totalFinishedCrates);
        inventory.put("skuCount", skuCount);
        inventory.put("warehouseCapacityCrates", warehouseCapacityCrates);
        inventory.put("warehouseUtilizationPct", (warehouseCapacityCrates != null && warehouseCapacityCrates > 0)
                ? round1(totalFinishedCrates * 100.0 / warehouseCapacityCrates) : null);

        long employeeCount = employeeRepository != null ? employeeRepository.count() : 0L;
        long bomCount = bomRepository != null ? bomRepository.count() : 0L;
        List<Map<String, Object>> ruleBasedInsights = buildRuleBasedInsights(
                period, financials, production, oee, rawMaterialSummary, inventory, machines);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("period", period);
        result.put("targets", targets);
        result.put("financials", financials);
        result.put("production", production);
        result.put("machines", machines);
        result.put("oee", oee);
        result.put("rawMaterials", rawMaterialSummary);
        result.put("inventory", inventory);
        result.put("employeeCount", employeeCount);
        result.put("bomCount", bomCount);
        result.put("ruleBasedInsights", ruleBasedInsights);
        return result;
    }

    private BigDecimal toBd(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal) return (BigDecimal) val;
        return new BigDecimal(val.toString());
    }

    private Map<String, Object> computeOeeFromAggregates(
            long activeProductionDays, int totalCrates, int goodCrates,
            List<MachineMaster> allMachines, List<MachineBreakdown> periodBreakdowns, Double shiftHoursPerDay
    ) {
        List<String> missing = new ArrayList<>();
        if (shiftHoursPerDay == null || shiftHoursPerDay <= 0) missing.add("shift_hours_per_day (in Settings)");
        if (activeProductionDays == 0) missing.add("production logs in selected period");
        int idealCapacityPerHour = allMachines.stream()
                .filter(m -> "MOULDING_MACHINE".equalsIgnoreCase(m.getAssetType()) && "Running".equalsIgnoreCase(m.getStatus()))
                .filter(m -> m.getCapacityPerHour() != null && m.getCapacityPerHour() > 0)
                .mapToInt(MachineMaster::getCapacityPerHour)
                .sum();
        if (idealCapacityPerHour <= 0) missing.add("capacity_per_hour on active MOULDING_MACHINE assets");
        if (totalCrates <= 0) missing.add("total_production > 0");

        int downtimeMinutes = periodBreakdowns.stream()
                .filter(b -> b.getMachine() == null || "MOULDING_MACHINE".equalsIgnoreCase(b.getMachine().getAssetType()))
                .mapToInt(b -> b.getDowntime() != null ? b.getDowntime() : 0)
                .sum();

        Map<String, Object> oee = new LinkedHashMap<>();
        oee.put("downtimeMinutes", downtimeMinutes);
        oee.put("downtimeHours", round2(downtimeMinutes / 60.0));
        oee.put("activeProductionDays", activeProductionDays);
        oee.put("idealCapacityPerHour", idealCapacityPerHour);
        oee.put("totalCrates", totalCrates);
        oee.put("goodCrates", goodCrates);

        if (!missing.isEmpty()) {
            oee.put("computable", false);
            oee.put("oeePct", null);
            oee.put("availabilityPct", null);
            oee.put("performancePct", null);
            oee.put("qualityPct", totalCrates > 0 ? round2(goodCrates * 100.0 / totalCrates) : null);
            oee.put("missingInputs", missing);
            oee.put("message", "OEE cannot be computed (missing: " + String.join(", ", missing) + ")");
            return oee;
        }

        double plannedMinutes = activeProductionDays * shiftHoursPerDay * 60.0;
        double operatingMinutes = Math.max(0.0, plannedMinutes - downtimeMinutes);
        double availability = plannedMinutes > 0 ? (operatingMinutes / plannedMinutes) : 0.0;
        double idealOutput = (operatingMinutes / 60.0) * idealCapacityPerHour;
        double performance = idealOutput > 0 ? (totalCrates / idealOutput) : 0.0;
        double quality = (double) goodCrates / totalCrates;
        oee.put("computable", true);
        oee.put("plannedMinutes", round1(plannedMinutes));
        oee.put("operatingMinutes", round1(operatingMinutes));
        oee.put("availabilityPct", round2(availability * 100.0));
        oee.put("performancePct", round2(performance * 100.0));
        oee.put("qualityPct", round2(quality * 100.0));
        oee.put("oeePct", round2(availability * performance * quality * 100.0));
        oee.put("missingInputs", Collections.emptyList());
        oee.put("message", "Computed from Availability x Performance x Quality");
        return oee;
    }

    /**
     * Pure deterministic calculation entry point (hand-checkable in JUnit 5 without Spring/DB).
     */
    public Map<String, Object> computeTruthSummary(
            LocalDate start, LocalDate end,
            List<Ppd> allPpd, List<Sales> allSales, List<PaymentCollection> allPayments, List<Expense> allExpenses,
            List<Inventory> allInventory, List<RawMaterial> allRawMaterials, List<StockMovement> allMovements, List<BomItem> allBom,
            List<MachineMaster> allMachines, List<MachineBreakdown> allBreakdowns, List<Transport> allTransports,
            List<EmployeeSalary> allSalaries, long employeeCount, List<Settings> allSettings
    ) {
        Map<String, String> cfg = new HashMap<>();
        for (Settings s : allSettings) {
            if (s.getConfigKey() != null && s.getConfigValue() != null) {
                cfg.put(s.getConfigKey(), s.getConfigValue().trim());
            }
        }

        // 1. Period metadata
        Map<String, Object> period = new LinkedHashMap<>();
        period.put("fromDate", start.toString());
        period.put("toDate", end.toString());
        period.put("label", start.format(LABEL_FMT) + " - " + end.format(LABEL_FMT));
        long periodDays = ChronoUnit.DAYS.between(start, end) + 1;
        period.put("days", periodDays);

        // 2. Targets & Capacities from Settings (null when missing -> UI shows "Not set")
        Map<String, Object> targets = extractTargets(cfg);
        Double shiftHoursPerDay = parseNullableDouble(cfg.get("shift_hours_per_day"));
        Double safetyStockHdpeKg = parseNullableDouble(cfg.get("safety_stock_hdpe_kg"));
        Integer warehouseCapacityCrates = parseNullableInt(cfg.get("warehouse_capacity_crates"));
        Integer monthlyTargetCrates = parseNullableInt(cfg.get("target_monthly_crates"));

        // 3. Filter period-scoped records
        List<Ppd> periodPpd = allPpd.stream()
                .filter(p -> p.getDate() != null && !p.getDate().isBefore(start) && !p.getDate().isAfter(end))
                .collect(Collectors.toList());

        List<Sales> periodSales = allSales.stream()
                .filter(s -> s.getDate() != null && !s.getDate().isBefore(start) && !s.getDate().isAfter(end))
                .collect(Collectors.toList());

        List<PaymentCollection> periodPayments = allPayments.stream()
                .filter(p -> p.getPaymentDate() != null && !p.getPaymentDate().isBefore(start) && !p.getPaymentDate().isAfter(end))
                .collect(Collectors.toList());

        List<Expense> periodExpenses = allExpenses.stream()
                .filter(e -> e.getDate() != null && !e.getDate().isBefore(start) && !e.getDate().isAfter(end))
                .collect(Collectors.toList());

        List<MachineBreakdown> periodBreakdowns = allBreakdowns.stream()
                .filter(b -> b.getDate() != null && !b.getDate().isBefore(start) && !b.getDate().isAfter(end))
                .collect(Collectors.toList());

        // 4. Canonical Financials (period-scoped + cumulative receivables)
        BigDecimal periodSalesTotal = periodSales.stream()
                .map(s -> s.getTotalAmount() != null ? s.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal periodCollectedTotal = periodPayments.stream()
                .map(p -> p.getAmountReceived() != null ? p.getAmountReceived() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Canonical Outstanding Receivables: SUM(t_sal_sales.remaining) across active sales (cumulative open AR)
        BigDecimal totalOutstandingReceivables = allSales.stream()
                .map(s -> s.getRemaining() != null ? s.getRemaining() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalAllTimeSales = allSales.stream()
                .map(s -> s.getTotalAmount() != null ? s.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalAllTimeCollected = allPayments.stream()
                .map(p -> p.getAmountReceived() != null ? p.getAmountReceived() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal periodOperatingExpense = periodExpenses.stream()
                .map(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal periodRawMaterialCost = allRawMaterials.stream()
                .filter(r -> r.getDate() != null && !r.getDate().isBefore(start) && !r.getDate().isAfter(end))
                .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal periodTransportCost = allTransports.stream()
                .filter(t -> t.getDate() != null && !t.getDate().isBefore(start) && !t.getDate().isAfter(end))
                .map(t -> t.getRent() != null ? t.getRent() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal periodSalaryCost = allSalaries.stream()
                .filter(s -> s.getPaidDate() != null && !s.getPaidDate().isBefore(start) && !s.getPaidDate().isAfter(end))
                .map(s -> s.getSalaryAmount() != null ? s.getSalaryAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> financials = new LinkedHashMap<>();
        financials.put("periodSalesTotal", periodSalesTotal);
        financials.put("periodCollectedTotal", periodCollectedTotal);
        financials.put("totalSalesAllTime", totalAllTimeSales);
        financials.put("totalCollectedAllTime", totalAllTimeCollected);
        financials.put("outstandingReceivables", totalOutstandingReceivables);
        financials.put("periodOperatingExpenses", periodOperatingExpense);
        financials.put("periodRawMaterialCost", periodRawMaterialCost);
        financials.put("periodTransportCost", periodTransportCost);
        financials.put("periodSalaryCost", periodSalaryCost);
        BigDecimal totalPeriodCost = periodOperatingExpense.add(periodRawMaterialCost).add(periodTransportCost).add(periodSalaryCost);
        financials.put("periodTotalCost", totalPeriodCost);
        financials.put("periodNetMargin", periodSalesTotal.subtract(totalPeriodCost));

        // 5. Production, Shift Split & Crate Split (100% from t_prd_ppd)
        int periodTotalCrates = periodPpd.stream().mapToInt(p -> p.getTotalProduction() != null ? p.getTotalProduction() : 0).sum();
        int periodGoodCrates = periodPpd.stream().mapToInt(p -> p.getSuccessful() != null ? p.getSuccessful() : 0).sum();
        int periodRejectedCrates = periodPpd.stream().mapToInt(p -> p.getRejected() != null ? p.getRejected() : 0).sum();

        List<Map<String, Object>> shiftSplit = computeShiftSplit(periodPpd, periodGoodCrates);
        List<Map<String, Object>> crateSplit = computeCrateSplit(periodPpd, periodGoodCrates);

        Map<String, Object> production = new LinkedHashMap<>();
        production.put("totalProduced", periodTotalCrates);
        production.put("goodCrates", periodGoodCrates);
        production.put("rejectedCrates", periodRejectedCrates);
        production.put("logCount", periodPpd.size());
        production.put("targetCrates", monthlyTargetCrates);
        production.put("targetAttainmentPct", (monthlyTargetCrates != null && monthlyTargetCrates > 0)
                ? round1(periodGoodCrates * 100.0 / monthlyTargetCrates) : null);
        production.put("shiftSplit", shiftSplit);
        production.put("crateSplit", crateSplit);

        // 6. Machine Fleet Summary (classifies MOULDING_MACHINE vs non-moulding assets)
        Map<String, Object> machines = computeMachineFleet(allMachines, periodBreakdowns);

        // 7. OEE (Availability x Performance x Quality) — never returns fake 94.8%
        Map<String, Object> oee = computeOee(periodPpd, allMachines, periodBreakdowns, shiftHoursPerDay);

        // 8. Burn Rate, Depletion & Raw Material Reconciliation (last 30 days ending `end`)
        int burnWindowDays = 30;
        Map<String, Object> rawMaterialSummary = computeBurnRateAndReconciliation(
                end, burnWindowDays, allRawMaterials, allMovements, safetyStockHdpeKg
        );

        // 9. Inventory & Warehouse Capacity Summary
        int totalFinishedCrates = allInventory.stream().mapToInt(i -> i.getCurrentStock() != null ? i.getCurrentStock() : 0).sum();
        Map<String, Object> inventory = new LinkedHashMap<>();
        inventory.put("totalFinishedCrates", totalFinishedCrates);
        inventory.put("skuCount", allInventory.size());
        inventory.put("warehouseCapacityCrates", warehouseCapacityCrates);
        inventory.put("warehouseUtilizationPct", (warehouseCapacityCrates != null && warehouseCapacityCrates > 0)
                ? round1(totalFinishedCrates * 100.0 / warehouseCapacityCrates) : null);

        // 10. Rule-Based Insights (derived strictly from the exact DTO fields above)
        List<Map<String, Object>> ruleBasedInsights = buildRuleBasedInsights(
                period, financials, production, oee, rawMaterialSummary, inventory, machines
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("period", period);
        result.put("targets", targets);
        result.put("financials", financials);
        result.put("production", production);
        result.put("machines", machines);
        result.put("oee", oee);
        result.put("rawMaterials", rawMaterialSummary);
        result.put("inventory", inventory);
        result.put("employeeCount", employeeCount);
        result.put("bomCount", allBom.size());
        result.put("ruleBasedInsights", ruleBasedInsights);
        return result;
    }

    public List<Map<String, Object>> computeShiftSplit(List<Ppd> periodPpd, int totalGoodCrates) {
        Map<String, Integer> byShift = new LinkedHashMap<>();
        for (Ppd p : periodPpd) {
            String shift = (p.getShift() != null && !p.getShift().isBlank()) ? p.getShift().trim() : "Unassigned";
            byShift.merge(shift, p.getSuccessful() != null ? p.getSuccessful() : 0, Integer::sum);
        }
        return byShift.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("shift", e.getKey());
                    row.put("crates", e.getValue());
                    row.put("sharePct", totalGoodCrates > 0 ? round1(e.getValue() * 100.0 / totalGoodCrates) : 0.0);
                    return row;
                })
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> computeCrateSplit(List<Ppd> periodPpd, int totalGoodCrates) {
        Map<String, Integer> byCrate = new LinkedHashMap<>();
        for (Ppd p : periodPpd) {
            String crate = (p.getCrateType() != null && !p.getCrateType().isBlank()) ? p.getCrateType().trim() : "Unspecified";
            byCrate.merge(crate, p.getSuccessful() != null ? p.getSuccessful() : 0, Integer::sum);
        }
        return byCrate.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("crateType", e.getKey());
                    row.put("crates", e.getValue());
                    row.put("sharePct", totalGoodCrates > 0 ? round1(e.getValue() * 100.0 / totalGoodCrates) : 0.0);
                    return row;
                })
                .collect(Collectors.toList());
    }

    public Map<String, Object> computeMachineFleet(List<MachineMaster> allMachines, List<MachineBreakdown> periodBreakdowns) {
        List<MachineMaster> mouldingMachines = allMachines.stream()
                .filter(m -> "MOULDING_MACHINE".equalsIgnoreCase(m.getAssetType()))
                .collect(Collectors.toList());

        long mouldingOnline = mouldingMachines.stream().filter(m -> "Running".equalsIgnoreCase(m.getStatus())).count();
        long mouldingMaint = mouldingMachines.stream().filter(m -> !"Running".equalsIgnoreCase(m.getStatus())).count();
        long auxiliaryCount = allMachines.size() - mouldingMachines.size();

        int fleetCapacityPerHour = mouldingMachines.stream()
                .filter(m -> "Running".equalsIgnoreCase(m.getStatus()) && m.getCapacityPerHour() != null && m.getCapacityPerHour() > 0)
                .mapToInt(MachineMaster::getCapacityPerHour)
                .sum();

        int totalDowntimeMinutes = periodBreakdowns.stream()
                .mapToInt(b -> b.getDowntime() != null ? b.getDowntime() : 0)
                .sum();

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("totalAssets", allMachines.size());
        map.put("mouldingTotal", mouldingMachines.size());
        map.put("mouldingOnline", mouldingOnline);
        map.put("mouldingMaintenanceOrIdle", mouldingMaint);
        map.put("auxiliaryAssets", auxiliaryCount);
        map.put("fleetCapacityPerHour", fleetCapacityPerHour);
        map.put("utilizationPct", !mouldingMachines.isEmpty() ? round1(mouldingOnline * 100.0 / mouldingMachines.size()) : null);
        map.put("downtimeMinutes", totalDowntimeMinutes);
        map.put("downtimeHours", round2(totalDowntimeMinutes / 60.0));
        return map;
    }

    public Map<String, Object> computeOee(
            List<Ppd> periodPpd,
            List<MachineMaster> allMachines,
            List<MachineBreakdown> periodBreakdowns,
            Double shiftHoursPerDay
    ) {
        List<String> missing = new ArrayList<>();
        if (shiftHoursPerDay == null || shiftHoursPerDay <= 0) {
            missing.add("shift_hours_per_day (in Settings)");
        }
        long activeProductionDays = periodPpd.stream()
                .map(Ppd::getDate)
                .filter(Objects::nonNull)
                .distinct()
                .count();
        if (activeProductionDays == 0) {
            missing.add("production logs in selected period");
        }

        List<MachineMaster> activeMoulding = allMachines.stream()
                .filter(m -> "MOULDING_MACHINE".equalsIgnoreCase(m.getAssetType()) && "Running".equalsIgnoreCase(m.getStatus()))
                .collect(Collectors.toList());
        int idealCapacityPerHour = activeMoulding.stream()
                .filter(m -> m.getCapacityPerHour() != null && m.getCapacityPerHour() > 0)
                .mapToInt(MachineMaster::getCapacityPerHour)
                .sum();
        if (idealCapacityPerHour <= 0) {
            missing.add("capacity_per_hour on active MOULDING_MACHINE assets");
        }

        int totalCrates = periodPpd.stream().mapToInt(p -> p.getTotalProduction() != null ? p.getTotalProduction() : 0).sum();
        int goodCrates = periodPpd.stream().mapToInt(p -> p.getSuccessful() != null ? p.getSuccessful() : 0).sum();
        if (totalCrates <= 0) {
            missing.add("total_production > 0");
        }

        int downtimeMinutes = periodBreakdowns.stream()
                .filter(b -> b.getMachine() == null || "MOULDING_MACHINE".equalsIgnoreCase(b.getMachine().getAssetType()))
                .mapToInt(b -> b.getDowntime() != null ? b.getDowntime() : 0)
                .sum();

        Map<String, Object> oee = new LinkedHashMap<>();
        oee.put("downtimeMinutes", downtimeMinutes);
        oee.put("downtimeHours", round2(downtimeMinutes / 60.0));
        oee.put("activeProductionDays", activeProductionDays);
        oee.put("idealCapacityPerHour", idealCapacityPerHour);
        oee.put("totalCrates", totalCrates);
        oee.put("goodCrates", goodCrates);

        if (!missing.isEmpty()) {
            oee.put("computable", false);
            oee.put("oeePct", null);
            oee.put("availabilityPct", null);
            oee.put("performancePct", null);
            oee.put("qualityPct", totalCrates > 0 ? round2(goodCrates * 100.0 / totalCrates) : null);
            oee.put("missingInputs", missing);
            oee.put("message", "OEE cannot be computed (missing: " + String.join(", ", missing) + ")");
            return oee;
        }

        double plannedMinutes = activeProductionDays * shiftHoursPerDay * 60.0;
        double operatingMinutes = Math.max(0.0, plannedMinutes - downtimeMinutes);
        double availability = plannedMinutes > 0 ? (operatingMinutes / plannedMinutes) : 0.0;
        double operatingHours = operatingMinutes / 60.0;
        double idealOutput = operatingHours * idealCapacityPerHour;
        double performance = idealOutput > 0 ? (totalCrates / idealOutput) : 0.0;
        double quality = (double) goodCrates / totalCrates;
        double oeeVal = availability * performance * quality * 100.0;

        oee.put("computable", true);
        oee.put("plannedMinutes", round1(plannedMinutes));
        oee.put("operatingMinutes", round1(operatingMinutes));
        oee.put("availabilityPct", round2(availability * 100.0));
        oee.put("performancePct", round2(performance * 100.0));
        oee.put("qualityPct", round2(quality * 100.0));
        oee.put("oeePct", round2(oeeVal));
        oee.put("missingInputs", Collections.emptyList());
        oee.put("message", "Computed from Availability x Performance x Quality");
        return oee;
    }

    public Map<String, Object> computeBurnRateAndReconciliation(
            LocalDate asOfDate,
            int windowDays,
            List<RawMaterial> allRawMaterials,
            List<StockMovement> allMovements,
            Double safetyStockKg
    ) {
        LocalDate windowStart = asOfDate.minusDays(windowDays - 1L);

        // Collect all known material names from both RawMaterial and StockMovement
        Set<String> materials = new LinkedHashSet<>();
        for (RawMaterial rm : allRawMaterials) {
            if (rm.getMaterialName() != null && !rm.getMaterialName().isBlank()) {
                materials.add(rm.getMaterialName().trim());
            }
        }
        for (StockMovement sm : allMovements) {
            if (sm.getMaterialName() != null && !sm.getMaterialName().isBlank()) {
                materials.add(sm.getMaterialName().trim());
            }
        }

        List<Map<String, Object>> items = new ArrayList<>();
        BigDecimal totalPurchased = BigDecimal.ZERO;
        BigDecimal totalConsumed = BigDecimal.ZERO;
        BigDecimal totalWasted = BigDecimal.ZERO;
        BigDecimal totalAvailable = BigDecimal.ZERO;
        BigDecimal totalWindowOutbound = BigDecimal.ZERO;

        for (String mat : materials) {
            BigDecimal purchased = allRawMaterials.stream()
                    .filter(r -> mat.equalsIgnoreCase(r.getMaterialName()))
                    .map(r -> r.getWeight() != null ? r.getWeight() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal opening = sumMovements(allMovements, mat, "OPENING", null, null);
            BigDecimal adjustments = sumMovements(allMovements, mat, "ADJUSTMENT", null, null);
            BigDecimal consumed = sumMovements(allMovements, mat, "PRODUCTION_CONSUME", null, null);
            BigDecimal wasted = sumMovements(allMovements, mat, "WASTAGE", null, null);

            BigDecimal available = opening.add(purchased).add(adjustments).subtract(consumed).subtract(wasted);
            if (available.compareTo(BigDecimal.ZERO) < 0) {
                available = BigDecimal.ZERO;
            }

            BigDecimal windowConsumed = sumMovements(allMovements, mat, "PRODUCTION_CONSUME", windowStart, asOfDate);
            BigDecimal windowWasted = sumMovements(allMovements, mat, "WASTAGE", windowStart, asOfDate);
            BigDecimal windowOutbound = windowConsumed.add(windowWasted);

            totalPurchased = totalPurchased.add(purchased);
            totalConsumed = totalConsumed.add(consumed);
            totalWasted = totalWasted.add(wasted);
            totalAvailable = totalAvailable.add(available);
            totalWindowOutbound = totalWindowOutbound.add(windowOutbound);

            items.add(buildForecastRow(mat, opening, purchased, consumed, wasted, available, windowOutbound, windowDays, safetyStockKg));
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("windowDays", windowDays);
        summary.put("windowStart", windowStart.toString());
        summary.put("windowEnd", asOfDate.toString());
        summary.put("totalPurchasedKg", totalPurchased);
        summary.put("totalConsumedKg", totalConsumed);
        summary.put("totalWastedKg", totalWasted);
        summary.put("totalAvailableKg", totalAvailable);
        summary.put("safetyStockKg", safetyStockKg);

        // Overall aggregate burn rate & depletion (same formula)
        Map<String, Object> aggregate = buildForecastRow(
                "ALL_MATERIALS", BigDecimal.ZERO, totalPurchased, totalConsumed, totalWasted,
                totalAvailable, totalWindowOutbound, windowDays, safetyStockKg
        );
        summary.put("burnRateKgPerDay", aggregate.get("burnRateKgPerDay"));
        summary.put("daysRemaining", aggregate.get("daysRemaining"));
        summary.put("depletionLabel", aggregate.get("depletionLabel"));
        summary.put("healthStatus", aggregate.get("healthStatus"));
        summary.put("hasUsageData", aggregate.get("hasUsageData"));
        summary.put("materials", items);
        return summary;
    }

    private Map<String, Object> buildForecastRow(
            String materialName,
            BigDecimal opening,
            BigDecimal purchased,
            BigDecimal consumed,
            BigDecimal wasted,
            BigDecimal available,
            BigDecimal windowOutbound,
            int windowDays,
            Double safetyStockKg
    ) {
        boolean hasUsage = windowOutbound.compareTo(BigDecimal.ZERO) > 0;
        Double burnRate = hasUsage
                ? windowOutbound.divide(BigDecimal.valueOf(windowDays), 3, RoundingMode.HALF_UP).doubleValue()
                : null;

        Double daysRemaining = null;
        String depletionLabel;
        String healthStatus;

        if (!hasUsage || burnRate == null || burnRate <= 0.0) {
            depletionLabel = "No usage data";
            if (available.compareTo(BigDecimal.ZERO) <= 0) {
                healthStatus = "OUT_OF_STOCK";
            } else if (safetyStockKg != null && available.doubleValue() < safetyStockKg) {
                healthStatus = "CRITICAL";
            } else {
                healthStatus = "NO_USAGE_DATA";
            }
        } else {
            daysRemaining = available.doubleValue() / burnRate;
            if (daysRemaining <= 0.0) {
                depletionLabel = "< 1 day (0h)";
            } else if (daysRemaining < 1.0) {
                long hours = Math.max(1L, Math.round(daysRemaining * 24.0));
                depletionLabel = "< 1 day (~" + hours + "h)";
            } else {
                depletionLabel = round1(daysRemaining) + " days";
            }

            if (available.compareTo(BigDecimal.ZERO) <= 0) {
                healthStatus = "OUT_OF_STOCK";
            } else if (daysRemaining <= 3.0 || (safetyStockKg != null && available.doubleValue() < safetyStockKg)) {
                healthStatus = "CRITICAL";
            } else if (daysRemaining <= 7.0) {
                healthStatus = "WARNING";
            } else {
                healthStatus = "HEALTHY";
            }
        }

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("materialName", materialName);
        row.put("openingKg", opening);
        row.put("purchasedKg", purchased);
        row.put("consumedKg", consumed);
        row.put("wastedKg", wasted);
        row.put("availableKg", available);
        row.put("hasUsageData", hasUsage);
        row.put("burnRateKgPerDay", burnRate);
        row.put("daysRemaining", daysRemaining != null ? round2(daysRemaining) : null);
        row.put("depletionLabel", depletionLabel);
        row.put("healthStatus", healthStatus);
        return row;
    }

    private BigDecimal sumMovements(List<StockMovement> movements, String mat, String reason, LocalDate from, LocalDate to) {
        return movements.stream()
                .filter(m -> mat.equalsIgnoreCase(m.getMaterialName()))
                .filter(m -> reason.equalsIgnoreCase(m.getReasonCode()))
                .filter(m -> from == null || (m.getDate() != null && !m.getDate().isBefore(from)))
                .filter(m -> to == null || (m.getDate() != null && !m.getDate().isAfter(to)))
                .map(m -> m.getQtyKg() != null ? m.getQtyKg() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Map<String, Object> extractTargets(Map<String, String> cfg) {
        Map<String, Object> targets = new LinkedHashMap<>();
        targets.put("monthlyTargetCrates", buildTargetEntry(cfg, "target_monthly_crates", "crates"));
        targets.put("warehouseCapacityCrates", buildTargetEntry(cfg, "warehouse_capacity_crates", "crates"));
        targets.put("safetyStockHdpeKg", buildTargetEntry(cfg, "safety_stock_hdpe_kg", "kg"));
        targets.put("shiftHoursPerDay", buildTargetEntry(cfg, "shift_hours_per_day", "hours/day"));
        return targets;
    }

    private Map<String, Object> buildTargetEntry(Map<String, String> cfg, String key, String defaultUnit) {
        String rawVal = cfg.get(key);
        Double val = parseNullableDouble(rawVal);
        Map<String, Object> entry = new LinkedHashMap<>();
        entry.put("key", key);
        entry.put("value", val);
        entry.put("unit", cfg.getOrDefault(key + "_unit", defaultUnit));
        entry.put("effectiveDate", cfg.getOrDefault(key + "_effective_date", null));
        entry.put("display", val != null ? (val % 1 == 0 ? String.valueOf(val.longValue()) : String.valueOf(val)) + " " + entry.get("unit") : "Not set");
        return entry;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> buildRuleBasedInsights(
            Map<String, Object> period,
            Map<String, Object> financials,
            Map<String, Object> production,
            Map<String, Object> oee,
            Map<String, Object> rawMaterials,
            Map<String, Object> inventory,
            Map<String, Object> machines
    ) {
        List<Map<String, Object>> insights = new ArrayList<>();
        String periodLabel = String.valueOf(period.get("label"));

        // 1. Production Target Insight (uses exact production.goodCrates & targetCrates)
        Integer goodCrates = (Integer) production.get("goodCrates");
        Integer targetCrates = (Integer) production.get("targetCrates");
        Double attainment = (Double) production.get("targetAttainmentPct");
        if (targetCrates != null && attainment != null) {
            insights.add(insight(
                    attainment >= 80.0 ? "success" : "warning",
                    "Production Target (" + periodLabel + ")",
                    String.format(Locale.US, "Good output is %,d / %,d crates (%.1f%% of configured target).", goodCrates, targetCrates, attainment)
            ));
        } else {
            insights.add(insight(
                    "info",
                    "Production Output (" + periodLabel + ")",
                    String.format(Locale.US, "Good output is %,d crates. Monthly target is Not set in Settings.", goodCrates)
            ));
        }

        // 2. Receivables Insight (uses exact financials.outstandingReceivables)
        BigDecimal outstanding = (BigDecimal) financials.get("outstandingReceivables");
        insights.add(insight(
                outstanding.compareTo(BigDecimal.ZERO) > 0 ? "warning" : "success",
                "Outstanding Receivables",
                String.format(Locale.US, "Total open customer receivables across active sales: ₹%,.2f.", outstanding.doubleValue())
        ));

        // 3. Raw Material Burn & Depletion Insight (uses exact rawMaterials fields)
        BigDecimal availKg = (BigDecimal) rawMaterials.get("totalAvailableKg");
        String depletion = String.valueOf(rawMaterials.get("depletionLabel"));
        Double safetyKg = (Double) rawMaterials.get("safetyStockKg");
        String safetyNote = safetyKg != null ? String.format(Locale.US, "Safety buffer: %,.0f kg.", safetyKg) : "Safety buffer: Not set.";
        insights.add(insight(
                "CRITICAL".equals(rawMaterials.get("healthStatus")) ? "danger" : "info",
                "Raw Material Stock Health",
                String.format(Locale.US, "Available stock: %,.1f kg. Depletion estimate (30d window): %s. %s", availKg.doubleValue(), depletion, safetyNote)
        ));

        // 4. OEE & Shift Split Insight (uses exact oee & production.shiftSplit)
        boolean oeeComputable = Boolean.TRUE.equals(oee.get("computable"));
        String oeeMsg = oeeComputable
                ? String.format(Locale.US, "Plant OEE is %.2f%% (A: %.1f%% x P: %.1f%% x Q: %.1f%%).",
                    (Double) oee.get("oeePct"), (Double) oee.get("availabilityPct"),
                    (Double) oee.get("performancePct"), (Double) oee.get("qualityPct"))
                : String.valueOf(oee.get("message"));
        List<Map<String, Object>> shifts = (List<Map<String, Object>>) production.get("shiftSplit");
        String shiftMsg = (shifts != null && !shifts.isEmpty())
                ? String.format(Locale.US, " Top shift: %s (%.1f%%).", shifts.get(0).get("shift"), (Double) shifts.get(0).get("sharePct"))
                : " No shift production logs in period.";
        insights.add(insight(oeeComputable ? "info" : "warning", "OEE & Shift Telemetry (" + periodLabel + ")", oeeMsg + shiftMsg));

        return insights;
    }

    private Map<String, Object> insight(String severity, String title, String message) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("severity", severity);
        m.put("title", title);
        m.put("message", message);
        m.put("labelType", "Rule-based insight");
        return m;
    }

    private Double parseNullableDouble(String val) {
        if (val == null || val.isBlank()) return null;
        try { return Double.parseDouble(val); } catch (NumberFormatException e) { return null; }
    }

    private Integer parseNullableInt(String val) {
        if (val == null || val.isBlank()) return null;
        try { return (int) Math.round(Double.parseDouble(val)); } catch (NumberFormatException e) { return null; }
    }

    private double round1(double v) { return Math.round(v * 10.0) / 10.0; }
    private double round2(double v) { return Math.round(v * 100.0) / 100.0; }
}
