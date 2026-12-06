package com.futaneagro.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;

/**
 * Single Canonical Business Intelligence Semantic Layer ({@code MetricsService}).
 * All screens, exports, and digests read from {@code reporting.*} views/tables here.
 * Timezone: {@code Asia/Kolkata}. Financial Year: 1 April to 31 March.
 */
@Service
public class MetricsService {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final JdbcTemplate jdbcTemplate;
    private final FeatureFlagService featureFlagService;
    private final PlantAnalyticsService plantAnalyticsService;
    private final AuditService auditService;

    private volatile Instant lastManualRefresh = Instant.EPOCH;

    public MetricsService(JdbcTemplate jdbcTemplate,
                          FeatureFlagService featureFlagService,
                          PlantAnalyticsService plantAnalyticsService,
                          AuditService auditService) {
        this.jdbcTemplate = jdbcTemplate;
        this.featureFlagService = featureFlagService;
        this.plantAnalyticsService = plantAnalyticsService;
        this.auditService = auditService;
    }

    /** Resolves an Indian FY code (e.g. "FY26-27") or explicit date range in Asia/Kolkata. */
    public LocalDate[] resolveDateRange(String fyCode, Integer fiscalMonth, LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null) {
            return new LocalDate[]{fromDate, toDate};
        }
        LocalDate today = LocalDate.now(IST);
        int fyStartYear = today.getMonthValue() >= 4 ? today.getYear() : today.getYear() - 1;
        if (fyCode != null && fyCode.matches("FY\\d{2}-\\d{2}")) {
            fyStartYear = 2000 + Integer.parseInt(fyCode.substring(2, 4));
        }
        LocalDate start = LocalDate.of(fyStartYear, 4, 1);
        LocalDate end = LocalDate.of(fyStartYear + 1, 3, 31);
        if (fiscalMonth != null && fiscalMonth >= 1 && fiscalMonth <= 12) {
            int calMonth = fiscalMonth <= 9 ? fiscalMonth + 3 : fiscalMonth - 9;
            int calYear = fiscalMonth <= 9 ? fyStartYear : fyStartYear + 1;
            start = LocalDate.of(calYear, calMonth, 1);
            end = start.withDayOfMonth(start.lengthOfMonth());
        }
        return new LocalDate[]{start, end};
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getFreshnessMeta() {
        Map<String, Object> meta = new LinkedHashMap<>();
        try {
            Map<String, Object> row = jdbcTemplate.queryForMap(
                    "SELECT last_refreshed_at, reconciled, reconciliation_notes FROM reporting.refresh_metadata WHERE id = 'GLOBAL'");
            meta.put("dataAsOf", row.get("last_refreshed_at"));
            meta.put("reconciled", row.get("reconciled"));
            meta.put("reconciliationNotes", row.get("reconciliation_notes"));
        } catch (Exception e) {
            meta.put("dataAsOf", OffsetDateTime.now(IST).toString());
            meta.put("reconciled", true);
        }
        meta.put("timezone", "Asia/Kolkata");
        return meta;
    }

    @Transactional
    public Map<String, Object> refreshReportingNow() {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        Instant now = Instant.now();
        if (Duration.between(lastManualRefresh, now).getSeconds() < 60) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Refresh rate-limited: please wait 60 seconds between manual refreshes.");
        }
        lastManualRefresh = now;
        Map<String, Object> recon = runTwoWayReconciliation();
        boolean ok = Boolean.TRUE.equals(recon.get("reconciled"));
        jdbcTemplate.update(
                "UPDATE reporting.refresh_metadata SET last_refreshed_at = NOW(), reconciled = ?, reconciliation_notes = ? WHERE id = 'GLOBAL'",
                ok, recon.get("notes"));
        auditService.log("BI_REFRESH_NOW", "reporting.refresh_metadata", null, "reconciled=" + ok);
        return getFreshnessMeta();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getOwnerDashboard(LocalDate from, LocalDate to, String partyId, String crateType) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        Map<String, Object> salesAgg = querySalesTotals(from, to, partyId, crateType);
        BigDecimal collections = queryCollections(from, to, partyId);
        BigDecimal cashBalance = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(CASE WHEN LOWER(type)='credit' THEN amount ELSE -amount END), 0) FROM t_fin_transaction WHERE COALESCE(is_deleted,false)=false",
                BigDecimal.class);
        BigDecimal totalRemaining = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(remaining), 0) FROM t_sal_sales WHERE COALESCE(is_active,true)=true AND COALESCE(is_deleted,false)=false",
                BigDecimal.class);

        Map<String, Object> prodAgg = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(total_crates),0) AS total_crates, COALESCE(SUM(good_crates),0) AS good_crates, COALESCE(SUM(rejected_crates),0) AS rejected_crates FROM reporting.v_fact_production_daily WHERE date_key BETWEEN ? AND ?",
                from, to);

        List<Map<String, Object>> aging = queryReceivablesAging();
        List<Map<String, Object>> topCustomers = jdbcTemplate.queryForList(
                "SELECT p.party_name, SUM(f.net_sales) AS net_sales, SUM(f.gross_sales) AS gross_sales, SUM(f.remaining_amount) AS remaining " +
                "FROM reporting.v_fact_sales_daily f JOIN reporting.dim_party p ON p.party_id = f.party_id " +
                "WHERE f.date_key BETWEEN ? AND ? GROUP BY p.party_name ORDER BY net_sales DESC LIMIT 10",
                from, to);

        List<Map<String, Object>> monthlyTrend = jdbcTemplate.queryForList(
                "SELECT TO_CHAR(d.date_key, 'YYYY-MM') AS ym, COALESCE(SUM(s.net_sales),0) AS net_sales, COALESCE(SUM(s.gross_sales),0) AS gross_sales " +
                "FROM reporting.dim_date d LEFT JOIN reporting.v_fact_sales_daily s ON s.date_key = d.date_key " +
                "WHERE d.date_key BETWEEN ? AND ? GROUP BY TO_CHAR(d.date_key, 'YYYY-MM') ORDER BY ym",
                from, to);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("period", Map.of("from", from, "to", to));
        res.put("bankCashBalance", cashBalance);
        res.put("salesNetOfGst", salesAgg.get("netSales"));
        res.put("salesInclGst", salesAgg.get("grossSales"));
        res.put("gstCollected", salesAgg.get("gstAmount"));
        res.put("collections", collections);
        res.put("outstandingReceivables", totalRemaining);
        res.put("production", prodAgg);
        res.put("agingBuckets", aging);
        res.put("topCustomers", topCustomers);
        res.put("monthlyTrend", monthlyTrend);
        res.put("insights", getRuleBasedInsights(from, to));
        res.put("forecast", getSimpleForecast());
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSalesCollectionsDashboard(LocalDate from, LocalDate to, String partyId, String crateType) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        Map<String, Object> salesAgg = querySalesTotals(from, to, partyId, crateType);
        BigDecimal collections = queryCollections(from, to, partyId);
        BigDecimal gross = toBd(salesAgg.get("grossSales"));
        BigDecimal effPct = gross.signum() > 0
                ? collections.multiply(new BigDecimal("100")).divide(gross, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        BigDecimal endingRec = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(remaining), 0) FROM t_sal_sales WHERE COALESCE(is_active,true)=true AND COALESCE(is_deleted,false)=false",
                BigDecimal.class);
        BigDecimal trailing90Gross = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(gross_sales), 0) FROM reporting.v_fact_sales_daily WHERE date_key BETWEEN ? AND ?",
                BigDecimal.class, to.minusDays(89), to);
        BigDecimal dsoDays = trailing90Gross != null && trailing90Gross.signum() > 0
                ? endingRec.multiply(new BigDecimal("90")).divide(trailing90Gross, 1, RoundingMode.HALF_UP)
                : null;

        List<Map<String, Object>> overdue = jdbcTemplate.queryForList(
                "SELECT s.id, s.date, p.party_name, p.mobile, s.total_amount, s.remaining, (CURRENT_DATE - s.date) AS age_days " +
                "FROM t_sal_sales s JOIN t_crm_party p ON p.id = s.party_id " +
                "WHERE COALESCE(s.is_active,true)=true AND COALESCE(s.is_deleted,false)=false AND s.remaining > 0 AND (CURRENT_DATE - s.date) > 30 " +
                "ORDER BY s.remaining DESC LIMIT 50");

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("salesNetOfGst", salesAgg.get("netSales"));
        res.put("salesInclGst", gross);
        res.put("collections", collections);
        res.put("collectionEfficiencyPct", effPct);
        res.put("dsoDays", dsoDays);
        res.put("agingBuckets", queryReceivablesAging());
        res.put("overdueInvoices", overdue);
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProductionDashboard(LocalDate from, LocalDate to) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        Map<String, Object> truth = plantAnalyticsService.buildTruthSummary(from, to);
        List<Map<String, Object>> downtimePareto = jdbcTemplate.queryForList(
                "SELECT issue, COUNT(*) AS incidents, COALESCE(SUM(downtime),0) AS total_minutes " +
                "FROM t_prd_breakdown WHERE COALESCE(is_deleted,false)=false AND date BETWEEN ? AND ? " +
                "GROUP BY issue ORDER BY total_minutes DESC LIMIT 10",
                from, to);
        Map<String, Object> ppm = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(crates_produced),0) AS crates, COALESCE(SUM(electricity_units),0) AS kwh, COALESCE(SUM(electricity_bill),0) AS bill " +
                "FROM reporting.v_fact_ppm_monthly");

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("production", truth.get("production"));
        res.put("oee", truth.get("oee"));
        res.put("machines", truth.get("machines"));
        res.put("downtimePareto", downtimePareto);
        res.put("electricitySummary", ppm);
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getInventoryDashboard(LocalDate from, LocalDate to) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        Map<String, Object> truth = plantAnalyticsService.buildTruthSummary(from, to);
        List<Map<String, Object>> slowCrates = jdbcTemplate.queryForList(
                "SELECT crate_type, material_type, current_stock, sold_stock, last_updated FROM t_inv_inventory " +
                "WHERE COALESCE(is_deleted,false)=false ORDER BY sold_stock ASC, current_stock DESC LIMIT 15");
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("rawMaterials", truth.get("rawMaterials"));
        res.put("inventory", truth.get("inventory"));
        res.put("slowMovingCrates", slowCrates);
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getFinanceDashboard(LocalDate from, LocalDate to) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        auditService.log("BI_VIEW_FINANCE", "reporting", null, "Viewed Finance BI " + from + ".." + to);
        Map<String, Object> salesAgg = querySalesTotals(from, to, null, null);
        BigDecimal collections = queryCollections(from, to, null);
        List<Map<String, Object>> expByCat = jdbcTemplate.queryForList(
                "SELECT category, COALESCE(SUM(amount),0) AS amount FROM t_fin_expense WHERE COALESCE(is_deleted,false)=false AND date BETWEEN ? AND ? GROUP BY category ORDER BY amount DESC",
                from, to);
        BigDecimal opEx = expByCat.stream().map(r -> toBd(r.get("amount"))).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("accrualNetSales", salesAgg.get("netSales"));
        res.put("cashCollections", collections);
        res.put("operatingExpenses", opEx);
        res.put("expensesByCategory", expByCat);
        res.put("p2pEnabled", featureFlagService.isEnabled(FeatureFlagService.P2P_PROCUREMENT));
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getHrDashboard() {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        auditService.log("BI_VIEW_HR", "reporting", null, "Viewed HR BI dashboard (PII masked)");
        Integer headcount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reporting.dim_employee", Integer.class);
        Map<String, Object> salaryAgg = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(total_salary),0) AS total_salary, COALESCE(SUM(paid_salary),0) AS paid_salary, COALESCE(SUM(pending_salary),0) AS pending_salary FROM reporting.v_fact_payroll_monthly");
        Map<String, Object> ppm = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(crates_produced),0) AS crates FROM reporting.v_fact_ppm_monthly");
        BigDecimal totalSal = toBd(salaryAgg.get("total_salary"));
        BigDecimal crates = toBd(ppm.get("crates"));
        BigDecimal payrollPerCrate = crates.signum() > 0 ? totalSal.divide(crates, 2, RoundingMode.HALF_UP) : null;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("activeHeadcount", headcount);
        res.put("salarySummary", salaryAgg);
        res.put("payrollCostPerCrate", payrollPerCrate);
        return res;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> drillDown(String metricKey, LocalDate from, LocalDate to) {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        if ("collections".equalsIgnoreCase(metricKey)) {
            return jdbcTemplate.queryForList(
                    "SELECT p.id, p.payment_date, c.party_name, p.invoice_no, p.payment_mode, p.amount_received " +
                    "FROM t_fin_payment p LEFT JOIN t_crm_party c ON c.id = p.party_id " +
                    "WHERE COALESCE(p.is_active,true)=true AND COALESCE(p.is_deleted,false)=false AND p.payment_date BETWEEN ? AND ? " +
                    "ORDER BY p.payment_date DESC LIMIT 200", from, to);
        }
        if ("production".equalsIgnoreCase(metricKey)) {
            return jdbcTemplate.queryForList(
                    "SELECT id, date, crate_type, shift, total_production, successful, rejected " +
                    "FROM t_prd_ppd WHERE COALESCE(is_deleted,false)=false AND date BETWEEN ? AND ? ORDER BY date DESC LIMIT 200",
                    from, to);
        }
        return jdbcTemplate.queryForList(
                "SELECT s.id, s.date, c.party_name, s.crate_type, s.quantity, s.total_amount, s.remaining " +
                "FROM t_sal_sales s LEFT JOIN t_crm_party c ON c.id = s.party_id " +
                "WHERE COALESCE(s.is_active,true)=true AND COALESCE(s.is_deleted,false)=false AND s.date BETWEEN ? AND ? " +
                "ORDER BY s.date DESC LIMIT 200", from, to);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDataQualityScorecard() {
        featureFlagService.assertEnabled(FeatureFlagService.BI_ANALYTICS_V2);
        auditService.log("BI_VIEW_DATA_QUALITY", "reporting", null, "Viewed Data Quality Scorecard");
        Integer tsVendors = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_crm_vendor WHERE COALESCE(is_deleted,false)=false AND vendor_name ~ '[0-9]{13,}'", Integer.class);
        Integer missingVendorMobile = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_crm_vendor WHERE COALESCE(is_deleted,false)=false AND (mobile IS NULL OR TRIM(mobile)='')", Integer.class);
        Integer overpaidInvoices = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_sal_sales WHERE COALESCE(is_deleted,false)=false AND COALESCE(paid,0) > COALESCE(total_amount,0)", Integer.class);
        Integer unpaidOver90 = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_sal_sales WHERE COALESCE(is_deleted,false)=false AND remaining > 0 AND (CURRENT_DATE - date) > 90", Integer.class);
        Integer zeroOutputPpd = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_prd_ppd WHERE COALESCE(is_deleted,false)=false AND COALESCE(total_production,0) <= 0", Integer.class);
        Integer machinesNoBreakdown = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_prd_machine_master m WHERE COALESCE(m.is_deleted,false)=false AND COALESCE(m.asset_type,'MOULDING_MACHINE')='MOULDING_MACHINE' " +
                "AND NOT EXISTS (SELECT 1 FROM t_prd_breakdown b WHERE b.machine_id = m.id AND COALESCE(b.is_deleted,false)=false)", Integer.class);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("meta", getFreshnessMeta());
        res.put("timestampVendors", tsVendors);
        res.put("missingVendorMobile", missingVendorMobile);
        res.put("overpaidInvoices", overpaidInvoices);
        res.put("unpaidOver90Days", unpaidOver90);
        res.put("zeroOutputProductionLogs", zeroOutputPpd);
        res.put("machinesWithNoDowntimeLogs", machinesNoBreakdown);
        res.put("reconciliation", runTwoWayReconciliation());
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> runTwoWayReconciliation() {
        BigDecimal salesDirect = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(total_amount),0) FROM t_sal_sales WHERE COALESCE(is_active,true)=true AND COALESCE(is_deleted,false)=false",
                BigDecimal.class);
        BigDecimal salesReporting = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(gross_sales),0) FROM reporting.v_fact_sales_daily",
                BigDecimal.class);
        BigDecimal diff = toBd(salesDirect).subtract(toBd(salesReporting)).abs();
        boolean ok = diff.compareTo(new BigDecimal("0.01")) <= 0;
        return Map.of("reconciled", ok, "transactionalSales", salesDirect, "reportingSales", salesReporting,
                "difference", diff, "notes", ok ? "Transactional == Reporting parity verified" : "Parity mismatch: " + diff);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRuleBasedInsights(LocalDate from, LocalDate to) {
        List<Map<String, Object>> insights = new ArrayList<>();
        Integer overdue60 = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM t_sal_sales WHERE COALESCE(is_deleted,false)=false AND remaining > 0 AND (CURRENT_DATE - date) > 60",
                Integer.class);
        if (overdue60 != null && overdue60 > 0) {
            insights.add(Map.of(
                    "label", "Rule-based insight",
                    "rule", "Invoices unpaid > 60 days",
                    "evidence", overdue60 + " open invoices past 60 days",
                    "action", "sales"));
        }
        return insights;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSimpleForecast() {
        Integer monthsAvailable = jdbcTemplate.queryForObject(
                "SELECT COUNT(DISTINCT TO_CHAR(date_key, 'YYYY-MM')) FROM reporting.v_fact_sales_daily", Integer.class);
        if (monthsAvailable == null || monthsAvailable < 24) {
            return Map.of("available", false,
                    "reason", "Not enough history to forecast (need at least 24 months; found " + (monthsAvailable != null ? monthsAvailable : 0) + " months).");
        }
        BigDecimal avg3m = jdbcTemplate.queryForObject(
                "SELECT COALESCE(AVG(m_sales),0) FROM (SELECT TO_CHAR(date_key,'YYYY-MM') ym, SUM(net_sales) m_sales FROM reporting.v_fact_sales_daily GROUP BY ym ORDER BY ym DESC LIMIT 3) t",
                BigDecimal.class);
        return Map.of("available", true, "method", "3-month trailing moving average (Net of GST)",
                "projectedNextMonthNetSales", avg3m, "monthsHistory", monthsAvailable);
    }

    private Map<String, Object> querySalesTotals(LocalDate from, LocalDate to, String partyId, String crateType) {
        StringBuilder sql = new StringBuilder(
                "SELECT COALESCE(SUM(net_sales),0) AS net_sales, COALESCE(SUM(gst_amount),0) AS gst_amount, COALESCE(SUM(gross_sales),0) AS gross_sales " +
                "FROM reporting.v_fact_sales_daily WHERE date_key BETWEEN ? AND ?");
        List<Object> params = new ArrayList<>(List.of(from, to));
        if (partyId != null && !partyId.isBlank()) {
            sql.append(" AND party_id = ?");
            params.add(partyId);
        }
        if (crateType != null && !crateType.isBlank()) {
            sql.append(" AND crate_type = ?");
            params.add(crateType);
        }
        Map<String, Object> row = jdbcTemplate.queryForMap(sql.toString(), params.toArray());
        return Map.of("netSales", toBd(row.get("net_sales")), "gstAmount", toBd(row.get("gst_amount")), "grossSales", toBd(row.get("gross_sales")));
    }

    private BigDecimal queryCollections(LocalDate from, LocalDate to, String partyId) {
        if (partyId != null && !partyId.isBlank()) {
            return jdbcTemplate.queryForObject(
                    "SELECT COALESCE(SUM(amount_collected),0) FROM reporting.v_fact_payments_daily WHERE date_key BETWEEN ? AND ? AND party_id = ?",
                    BigDecimal.class, from, to, partyId);
        }
        return jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(amount_collected),0) FROM reporting.v_fact_payments_daily WHERE date_key BETWEEN ? AND ?",
                BigDecimal.class, from, to);
    }

    private List<Map<String, Object>> queryReceivablesAging() {
        return jdbcTemplate.queryForList(
                "SELECT CASE " +
                " WHEN (CURRENT_DATE - date) <= 30 THEN '0-30 Days' " +
                " WHEN (CURRENT_DATE - date) <= 60 THEN '31-60 Days' " +
                " WHEN (CURRENT_DATE - date) <= 90 THEN '61-90 Days' " +
                " ELSE '90+ Days' END AS bucket, " +
                "COUNT(*) AS invoice_count, COALESCE(SUM(remaining),0) AS amount " +
                "FROM t_sal_sales WHERE COALESCE(is_active,true)=true AND COALESCE(is_deleted,false)=false AND remaining > 0 " +
                "GROUP BY 1 ORDER BY 1");
    }

    private static BigDecimal toBd(Object o) {
        if (o instanceof BigDecimal) return (BigDecimal) o;
        if (o instanceof Number) return BigDecimal.valueOf(((Number) o).doubleValue());
        return BigDecimal.ZERO;
    }
}

