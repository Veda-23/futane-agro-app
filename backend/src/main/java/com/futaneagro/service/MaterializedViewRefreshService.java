package com.futaneagro.service;

import com.futaneagro.config.SchedulingConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * <h3>Materialized View Refresh Service & Readers</h3>
 * <p>
 * Manages periodic concurrent refresh of {@code mv_monthly_sales_summary}
 * under clustered ShedLock coordination.
 * </p>
 */
@Service
public class MaterializedViewRefreshService {

    private static final Logger log = LoggerFactory.getLogger(MaterializedViewRefreshService.class);

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired(required = false)
    private SchedulingConfig.DistributedLockService lockService;

    /**
     * Refreshes the monthly sales materialized view concurrently every hour.
     * Uses ShedLock if available to ensure only one cluster node executes refresh.
     */
    @Scheduled(cron = "${app.matview.refresh-cron:0 0 * * * *}")
    public void refreshMonthlySalesSummary() {
        if (lockService != null && !lockService.acquireLock("refresh_mv_monthly_sales", 300_000L)) {
            log.debug("[MATVIEW] Lock held by another cluster instance. Skipping refresh.");
            return;
        }

        try {
            long start = System.currentTimeMillis();
            jdbcTemplate.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_sales_summary;");
            log.info("[MATVIEW] Refreshed mv_monthly_sales_summary concurrently in {} ms.", System.currentTimeMillis() - start);
        } catch (Exception e) {
            log.warn("[MATVIEW] Materialized view refresh skipped: {}", e.getMessage());
        }
    }

    /**
     * Reader method returning aggregated monthly KPIs directly from the materialized view.
     */
    public List<Map<String, Object>> getMonthlySalesSummary() {
        try {
            return jdbcTemplate.queryForList(
                    "SELECT summary_year, summary_month, total_orders, total_units_sold, " +
                    "gross_sales_turnover, total_amount_collected, outstanding_receivables, total_gst_liability " +
                    "FROM mv_monthly_sales_summary ORDER BY summary_year DESC, summary_month DESC LIMIT 36");
        } catch (Exception e) {
            log.warn("[MATVIEW] Falling back from materialized view: {}", e.getMessage());
            return List.of();
        }
    }
}
