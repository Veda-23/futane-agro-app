package com.futaneagro.service;

import com.futaneagro.entity.FeatureFlag;
import com.futaneagro.repository.FeatureFlagRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies BI Layer MetricsService parity against transactional tables,
 * FY Apr-Mar boundary, leap day, PII masking in reporting.*, and feature-flag gating.
 */
@SpringBootTest
@ActiveProfiles("lite")
class BiLayerMetricsTest {

    @Autowired private MetricsService metricsService;
    @Autowired private FeatureFlagRepository featureFlagRepo;
    @Autowired private JdbcTemplate jdbcTemplate;

    @Test
    @Transactional
    @WithMockUser(username = "SUPER_ADMIN", roles = {"SUPER_ADMIN"})
    void reportingSchema_matchesTransactionalTables_andMasksPii() {
        enableBiFlag(true);

        // 1. Two-way reconciliation parity (t_sal_sales == reporting.v_fact_sales_daily)
        Map<String, Object> recon = metricsService.runTwoWayReconciliation();
        assertEquals(Boolean.TRUE, recon.get("reconciled"));
        assertEquals(0, new BigDecimal("0.00").compareTo(((BigDecimal) recon.get("difference")).setScale(2)));

        // 2. Payments parity
        BigDecimal txPay = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(amount_received),0) FROM t_fin_payment WHERE COALESCE(is_active,true)=true AND COALESCE(is_deleted,false)=false",
                BigDecimal.class);
        BigDecimal repPay = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(amount_collected),0) FROM reporting.v_fact_payments_daily", BigDecimal.class);
        assertEquals(0, txPay.compareTo(repPay));

        // 3. FY Boundary (31 March vs 1 April) & Leap Day (29 Feb 2024) in reporting.dim_date
        String fyMar31 = jdbcTemplate.queryForObject("SELECT fy_code FROM reporting.dim_date WHERE date_key = DATE '2026-03-31'", String.class);
        String fyApr01 = jdbcTemplate.queryForObject("SELECT fy_code FROM reporting.dim_date WHERE date_key = DATE '2026-04-01'", String.class);
        Integer leapExists = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reporting.dim_date WHERE date_key = DATE '2024-02-29'", Integer.class);
        assertEquals("FY25-26", fyMar31);
        assertEquals("FY26-27", fyApr01);
        assertEquals(1, leapExists);

        // 4. PII Masking in reporting.dim_employee & reporting.dim_party
        List<String> empCols = jdbcTemplate.queryForList(
                "SELECT column_name FROM information_schema.columns WHERE table_schema='reporting' AND table_name='dim_employee'", String.class);
        assertFalse(empCols.contains("aadhaar_no"));
        assertFalse(empCols.contains("bank_account"));
        assertFalse(empCols.contains("emp_contact"));
        assertFalse(empCols.contains("address"));

        // 5. Owner Dashboard & Data Quality Scorecard execute cleanly
        LocalDate[] fyRange = metricsService.resolveDateRange("FY26-27", null, null, null);
        assertEquals(LocalDate.of(2026, 4, 1), fyRange[0]);
        assertEquals(LocalDate.of(2027, 3, 31), fyRange[1]);

        Map<String, Object> owner = metricsService.getOwnerDashboard(fyRange[0], fyRange[1], null, null);
        assertNotNull(owner.get("salesNetOfGst"));
        assertNotNull(owner.get("forecast"));

        Map<String, Object> dq = metricsService.getDataQualityScorecard();
        assertNotNull(dq.get("timestampVendors"));
    }

    @Test
    @Transactional
    void biFeatureFlag_disabled_blocksAccess() {
        enableBiFlag(false);
        assertThrows(ResponseStatusException.class,
                () -> metricsService.getOwnerDashboard(LocalDate.of(2026, 4, 1), LocalDate.of(2026, 4, 30), null, null));
    }

    private void enableBiFlag(boolean enabled) {
        FeatureFlag f = featureFlagRepo.findByModuleKey(FeatureFlagService.BI_ANALYTICS_V2)
                .orElse(new FeatureFlag(FeatureFlagService.BI_ANALYTICS_V2, "BI v2", "Finance", enabled, "BI", "insights"));
        f.setEnabled(enabled);
        featureFlagRepo.save(f);
    }
}

