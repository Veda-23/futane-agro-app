package com.futaneagro.config;

import com.futaneagro.security.TenantContext;
import org.hibernate.Session;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import javax.persistence.EntityManager;
import javax.persistence.PersistenceContext;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * Enables Hibernate's {@code tenantFilter} on the active JPA {@link Session} for each
 * incoming HTTP request when {@code app.multitenancy.enabled=true}.
 * <p>
 * Uses Spring MVC {@link HandlerInterceptor} instead of AspectJ so no extra AOP dependency
 * or proxy overhead is added to the 512 MB / 1 GB EC2 runtime budget.
 */
@Component
public class TenantFilterInterceptor implements HandlerInterceptor {

    @PersistenceContext
    private EntityManager entityManager;

    @Value("${app.multitenancy.enabled:false}")
    private boolean multitenancyEnabled;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!multitenancyEnabled || TenantContext.isPlatformBypass()) {
            return true;
        }
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank()) {
            return true;
        }
        Session session = entityManager.unwrap(Session.class);
        if (session != null && session.isOpen()) {
            org.hibernate.Filter filter = session.enableFilter("tenantFilter");
            filter.setParameter("tenantId", tenantId);
        }
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        if (!multitenancyEnabled) {
            return;
        }
        try {
            Session session = entityManager.unwrap(Session.class);
            if (session != null && session.isOpen() && session.getEnabledFilter("tenantFilter") != null) {
                session.disableFilter("tenantFilter");
            }
        } catch (Exception ignored) {
            // Session already closed for this request
        }
    }
}
