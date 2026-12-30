package com.futaneagro.security;

import com.futaneagro.repository.TenantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Resolves the active tenant schema from {@code X-Tenant-ID} header (Option A isolation).
 *
 * Feature-flagged OFF by default ({@code app.multitenant.schema-isolation.enabled=false})
 * so existing Futane Agro Industries (`public` schema) behavior is 100% unchanged.
 * Always clears {@link TenantContext} in {@code finally} to prevent ThreadLocal leaks.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class TenantResolutionFilter extends OncePerRequestFilter {

    public static final String TENANT_HEADER = "X-Tenant-ID";

    @Value("${app.multitenant.schema-isolation.enabled:false}")
    private boolean isolationEnabled;

    @Autowired(required = false)
    private TenantRepository tenantRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            if (!isolationEnabled || tenantRepository == null) {
                TenantContext.setSchema(TenantContext.DEFAULT_SCHEMA);
                filterChain.doFilter(request, response);
                return;
            }

            String tenantId = request.getHeader(TENANT_HEADER);
            if (tenantId == null || tenantId.isBlank() || "cli_futane_default".equals(tenantId.trim())) {
                TenantContext.setSchema(TenantContext.DEFAULT_SCHEMA);
            } else {
                var tenantOpt = tenantRepository.findByIdAndIsActiveTrue(tenantId.trim());
                if (tenantOpt.isEmpty() || !"ACTIVE".equalsIgnoreCase(tenantOpt.get().getStatus())) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\":\"Unknown or inactive tenant\"}");
                    return;
                }
                String safeSlug = tenantOpt.get().getSlug().toLowerCase().replaceAll("[^a-z0-9_]", "_");
                TenantContext.setSchema("tenant_" + safeSlug);
            }

            response.setHeader("X-Active-Tenant-Schema", TenantContext.getSchema());
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
