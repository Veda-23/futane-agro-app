package com.futaneagro.service;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Coordinates scheduled maintenance mode state for zero-surprise releases.
 * When enabled, write endpoints are blocked with HTTP 503 while reads and
 * Super Admin maintenance toggles remain accessible.
 */
@Service
public class MaintenanceModeService {

    private static final String DEFAULT_MESSAGE = "Update in progress, please save your work";

    private final AtomicBoolean enabled = new AtomicBoolean(false);
    private final AtomicReference<String> message = new AtomicReference<>(DEFAULT_MESSAGE);
    private final AtomicReference<String> updatedBy = new AtomicReference<>("system");
    private final AtomicReference<Instant> updatedAt = new AtomicReference<>(null);

    public boolean isEnabled() {
        return enabled.get();
    }

    public String getMessage() {
        return message.get();
    }

    public String getUpdatedBy() {
        return updatedBy.get();
    }

    public Instant getUpdatedAt() {
        return updatedAt.get();
    }

    public void setMaintenance(boolean enable, String customMessage, String actor) {
        this.enabled.set(enable);
        if (customMessage != null && !customMessage.trim().isEmpty()) {
            this.message.set(customMessage.trim());
        } else {
            this.message.set(DEFAULT_MESSAGE);
        }
        this.updatedBy.set(actor != null ? actor : "SUPER_ADMIN");
        this.updatedAt.set(Instant.now());
    }
}
