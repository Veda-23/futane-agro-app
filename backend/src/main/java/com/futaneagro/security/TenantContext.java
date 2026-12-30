package com.futaneagro.security;

import java.util.regex.Pattern;

/**
 * Thread-local holder for the active tenant PostgreSQL schema name (Option A isolation).
 * Defaults strictly to {@code public} so existing Futane Agro Industries behavior is unchanged.
 * Enforces an allow-list regex to make SQL injection via schema names impossible.
 */
public final class TenantContext {

    public static final String DEFAULT_SCHEMA = "public";
    private static final Pattern SAFE_SCHEMA = Pattern.compile("^[a-z][a-z0-9_]{1,48}$");
    private static final ThreadLocal<String> CURRENT_SCHEMA = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void setSchema(String schemaName) {
        if (schemaName == null || schemaName.isBlank()) {
            CURRENT_SCHEMA.set(DEFAULT_SCHEMA);
            return;
        }
        String normalized = schemaName.trim().toLowerCase();
        if (!SAFE_SCHEMA.matcher(normalized).matches()) {
            throw new IllegalArgumentException("Invalid tenant schema identifier");
        }
        CURRENT_SCHEMA.set(normalized);
    }

    public static String getSchema() {
        String schema = CURRENT_SCHEMA.get();
        return (schema != null && SAFE_SCHEMA.matcher(schema).matches()) ? schema : DEFAULT_SCHEMA;
    }

    public static void clear() {
        CURRENT_SCHEMA.remove();
    }
}
