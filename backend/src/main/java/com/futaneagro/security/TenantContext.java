package com.futaneagro.security;

import com.futaneagro.entity.Tenant;

/**
 * Request-scoped ThreadLocal holder for the authenticated tenant identifier.
 * <p>
 * Security invariant: populated strictly server-side from the verified JWT {@code tenantId} claim
 * inside {@link JwtRequestFilter} (never from unverified headers, dropdowns, or browser storage),
 * and ALWAYS cleared in a {@code finally} block at the end of each request to prevent cross-request bleed.
 */
public final class TenantContext {

    private static final ThreadLocal<String> CURRENT_TENANT = new ThreadLocal<>();
    private static final ThreadLocal<Boolean> PLATFORM_BYPASS = ThreadLocal.withInitial(() -> Boolean.FALSE);

    private TenantContext() {
    }

    public static void setTenantId(String tenantId) {
        if (tenantId == null || tenantId.isBlank()) {
            CURRENT_TENANT.remove();
        } else {
            CURRENT_TENANT.set(tenantId.trim());
        }
    }

    /** Returns the bound tenant ID, or {@code null} if none is bound on the current thread. */
    public static String getTenantId() {
        return CURRENT_TENANT.get();
    }

    /**
     * Returns the bound tenant ID, or {@link Tenant#DEFAULT_TENANT_ID} for legacy single-tenant
     * background jobs / migrations when no request context is present.
     */
    public static String getTenantIdOrDefault() {
        String tenantId = CURRENT_TENANT.get();
        return (tenantId != null && !tenantId.isBlank()) ? tenantId : Tenant.DEFAULT_TENANT_ID;
    }

    /** Strictly requires a bound tenant ID; throws if missing to prevent accidental cross-tenant access. */
    public static String requireTenantId() {
        String tenantId = CURRENT_TENANT.get();
        if (tenantId == null || tenantId.isBlank()) {
            throw new IllegalStateException("TenantContext is not bound for this request.");
        }
        return tenantId;
    }

    /** Enables platform-level cross-tenant scope strictly for audited Platform Admin operations. */
    public static void setPlatformBypass(boolean bypass) {
        PLATFORM_BYPASS.set(bypass);
    }

    public static boolean isPlatformBypass() {
        return Boolean.TRUE.equals(PLATFORM_BYPASS.get());
    }

    public static void clear() {
        CURRENT_TENANT.remove();
        PLATFORM_BYPASS.remove();
    }
}
