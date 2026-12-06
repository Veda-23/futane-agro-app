package com.futaneagro.service;

import com.futaneagro.entity.Settings;
import com.futaneagro.repository.SettingsRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Manages Emergency Read-Only Mode (manual Super Admin toggle + automatic trigger
 * when a database restore is in progress or PostgreSQL is in read-only recovery).
 */
@Service
public class EmergencyModeService {

    public static final String SETTING_KEY = "system_emergency_readonly";

    private final SettingsRepository settingsRepository;
    private final JdbcTemplate jdbcTemplate;
    private final AuditService auditService;

    private final AtomicBoolean restoreInProgress = new AtomicBoolean(false);

    public EmergencyModeService(SettingsRepository settingsRepository,
                                JdbcTemplate jdbcTemplate,
                                AuditService auditService) {
        this.settingsRepository = settingsRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.auditService = auditService;
    }

    public void setRestoreInProgress(boolean active) {
        restoreInProgress.set(active);
    }

    public boolean isRestoreInProgress() {
        return restoreInProgress.get();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStatus() {
        boolean manual = settingsRepository.findByConfigKey(SETTING_KEY)
                .map(s -> "true".equalsIgnoreCase(s.getConfigValue()))
                .orElse(false);
        boolean restoring = restoreInProgress.get();
        boolean dbReadOnly = false;
        try {
            Boolean inRecovery = jdbcTemplate.queryForObject("SELECT pg_is_in_recovery()", Boolean.class);
            String txReadOnly = jdbcTemplate.queryForObject("SHOW transaction_read_only", String.class);
            dbReadOnly = Boolean.TRUE.equals(inRecovery) || "on".equalsIgnoreCase(txReadOnly);
        } catch (Exception ignored) {}

        boolean active = manual || restoring || dbReadOnly;
        String reason = restoring ? "Database restore in progress"
                : dbReadOnly ? "Database is in read-only recovery mode"
                : manual ? "Enabled by Super Admin"
                : "Normal operation";

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("readOnly", active);
        res.put("manual", manual);
        res.put("restoreInProgress", restoring);
        res.put("dbReadOnly", dbReadOnly);
        res.put("reason", reason);
        return res;
    }

    @Transactional
    public Map<String, Object> setManualReadOnly(boolean enabled, String reason) {
        Settings s = settingsRepository.findByConfigKey(SETTING_KEY)
                .orElse(new Settings(SETTING_KEY, String.valueOf(enabled)));
        s.setConfigValue(String.valueOf(enabled));
        settingsRepository.save(s);
        auditService.log(enabled ? "EMERGENCY_READONLY_ON" : "EMERGENCY_READONLY_OFF",
                "t_sys_settings", null, reason != null ? reason : "Toggled by Super Admin");
        return getStatus();
    }
}
