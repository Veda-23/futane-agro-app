package com.futaneagro.security;

import com.futaneagro.service.MaintenanceModeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Blocks mutating API requests during an active Super Admin maintenance window
 * while allowing read traffic, login/logout, actuator checks, and the maintenance toggle itself.
 */
@Component
@Order(1)
public class MaintenanceModeFilter extends OncePerRequestFilter {

    @Autowired
    private MaintenanceModeService maintenanceModeService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        if (!maintenanceModeService.isEnabled()) {
            filterChain.doFilter(request, response);
            return;
        }

        String method = request.getMethod();
        String uri = request.getRequestURI();

        boolean isReadOnlyMethod = "GET".equalsIgnoreCase(method)
                || "HEAD".equalsIgnoreCase(method)
                || "OPTIONS".equalsIgnoreCase(method);

        boolean isExemptPath = uri.startsWith("/api/system/maintenance")
                || uri.startsWith("/api/users/login")
                || uri.startsWith("/api/users/logout")
                || uri.startsWith("/actuator/");

        if (isReadOnlyMethod || isExemptPath) {
            filterChain.doFilter(request, response);
            return;
        }

        response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
        response.setContentType("application/json;charset=UTF-8");
        String safeMsg = maintenanceModeService.getMessage().replace("\"", "\\\"");
        response.getWriter().write("{\"code\":\"MAINTENANCE_MODE\",\"message\":\"" + safeMsg + "\"}");
    }
}
