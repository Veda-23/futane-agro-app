package com.futaneagro.service;

import com.futaneagro.repository.SettingsRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Map;

/**
 * Scheduled BI Digests (08:00 IST Daily Owner Digest, Monday Weekly Summary, Month-End Pack)
 * dispatched via {@link OutboxService}. Strictly excludes salary and personal PII.
 */
@Service
public class BiDigestService {

    private final MetricsService metricsService;
    private final FeatureFlagService featureFlagService;
    private final SettingsRepository settingsRepository;
    private final OutboxService outboxService;

    public BiDigestService(MetricsService metricsService,
                           FeatureFlagService featureFlagService,
                           SettingsRepository settingsRepository,
                           OutboxService outboxService) {
        this.metricsService = metricsService;
        this.featureFlagService = featureFlagService;
        this.settingsRepository = settingsRepository;
        this.outboxService = outboxService;
    }

    @Scheduled(cron = "0 0 8 * * ?", zone = "Asia/Kolkata")
    @Transactional
    public void sendDailyOwnerDigest() {
        if (!isDigestActive()) return;
        LocalDate yesterday = LocalDate.now(MetricsService.IST).minusDays(1);
        Map<String, Object> summary = metricsService.getOwnerDashboard(yesterday, yesterday, null, null);
        String payload = String.format(
                "{\"digest\":\"DAILY_OWNER\",\"date\":\"%s\",\"salesNet\":%s,\"collections\":%s,\"receivables\":%s}",
                yesterday, summary.get("salesNetOfGst"), summary.get("collections"), summary.get("outstandingReceivables"));
        outboxService.publishEvent("BI_DIGEST", yesterday.toString(), "DAILY_OWNER_DIGEST", payload);
    }

    @Scheduled(cron = "0 0 8 * * MON", zone = "Asia/Kolkata")
    @Transactional
    public void sendWeeklySummary() {
        if (!isDigestActive()) return;
        LocalDate end = LocalDate.now(MetricsService.IST).minusDays(1);
        LocalDate start = end.minusDays(6);
        Map<String, Object> summary = metricsService.getOwnerDashboard(start, end, null, null);
        String payload = String.format(
                "{\"digest\":\"WEEKLY_SUMMARY\",\"from\":\"%s\",\"to\":\"%s\",\"salesNet\":%s,\"collections\":%s}",
                start, end, summary.get("salesNetOfGst"), summary.get("collections"));
        outboxService.publishEvent("BI_DIGEST", start + "_" + end, "WEEKLY_SUMMARY_DIGEST", payload);
    }

    private boolean isDigestActive() {
        if (!featureFlagService.isEnabled(FeatureFlagService.BI_ANALYTICS_V2)) return false;
        return settingsRepository.findByConfigKey("bi_digest_paused")
                .map(s -> !"true".equalsIgnoreCase(s.getConfigValue()))
                .orElse(true);
    }
}

