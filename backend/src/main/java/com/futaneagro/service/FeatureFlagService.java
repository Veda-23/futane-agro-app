package com.futaneagro.service;

import com.futaneagro.entity.FeatureFlag;
import com.futaneagro.repository.FeatureFlagRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Centralized Feature Flag evaluation service backed by {@code t_sys_feature_flags}.
 * Defaults to {@code false} if a flag is not yet seeded so new modules remain safely gated.
 */
@Service
public class FeatureFlagService {

    public static final String P2P_PROCUREMENT = "p2p_procurement_enabled";
    public static final String TRACEABILITY_LOTS = "traceability_lots_enabled";
    public static final String ALLOW_NEGATIVE_STOCK = "allow_negative_stock";
    public static final String BI_ANALYTICS_V2 = "bi_analytics_v2_enabled";
    public static final String BACKFILL_MODE = "backfill_mode_enabled";

    private final FeatureFlagRepository featureFlagRepository;

    public FeatureFlagService(FeatureFlagRepository featureFlagRepository) {
        this.featureFlagRepository = featureFlagRepository;
    }

    /**
     * Checks whether the specified feature flag is enabled.
     *
     * @param moduleKey Feature flag key in {@code t_sys_feature_flags}.
     * @return {@code true} only when explicitly present and enabled; {@code false} otherwise.
     */
    @Transactional(readOnly = true)
    public boolean isEnabled(String moduleKey) {
        return featureFlagRepository.findByModuleKey(moduleKey)
                .map(f -> Boolean.TRUE.equals(f.getEnabled()))
                .orElse(false);
    }

    /**
     * Guards an endpoint or service operation behind a feature flag.
     *
     * @param moduleKey Feature flag key.
     * @throws ResponseStatusException HTTP 403 if the feature is disabled.
     */
    public void assertEnabled(String moduleKey) {
        if (!isEnabled(moduleKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Feature '" + moduleKey + "' is currently disabled. Enable it in Settings -> Feature Flags.");
        }
    }
}
