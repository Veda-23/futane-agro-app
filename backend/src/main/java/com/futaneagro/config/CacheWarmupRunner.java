package com.futaneagro.config;

import com.futaneagro.controller.AdminControlCenterController;
import com.futaneagro.controller.DashboardController;
import com.futaneagro.controller.PartyController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Warms HikariCP TLS connections and core Caffeine caches in the background
 * immediately after startup so the first user login & dashboard load do not
 * pay cold-connection latency over WAN.
 */
@Component
public class CacheWarmupRunner {

    private static final Logger logger = LoggerFactory.getLogger(CacheWarmupRunner.class);

    @Autowired(required = false)
    private AdminControlCenterController adminControlCenterController;

    @Autowired(required = false)
    private DashboardController dashboardController;

    @Autowired(required = false)
    private PartyController partyController;

    @EventListener(ApplicationReadyEvent.class)
    public void warmupAsync() {
        Thread t = new Thread(() -> {
            try {
                long start = System.currentTimeMillis();
                if (adminControlCenterController != null) {
                    adminControlCenterController.getBrandingSettings();
                }
                if (dashboardController != null) {
                    dashboardController.getStats();
                    dashboardController.getCharts();
                    dashboardController.getTruthSummary(null, null);
                }
                if (partyController != null) {
                    partyController.getAllParties();
                }
                logger.info("Background cache warmup completed in {} ms", System.currentTimeMillis() - start);
            } catch (Exception e) {
                logger.debug("Non-critical cache warmup skipped: {}", e.getMessage());
            }
        }, "futane-cache-warmup");
        t.setDaemon(true);
        t.start();
    }
}
