package com.futaneagro.security;

import com.futaneagro.service.EmergencyModeService;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.Set;

/**
 * Blocks mutating HTTP requests when Emergency Read-Only Mode is active,
 * while allowing GET/HEAD/OPTIONS, login/logout, and Super Admin emergency/restore endpoints.
 */
@Component
@Order(20)
public class EmergencyReadOnlyFilter extends OncePerRequestFilter {

    private static final Set<String> ALLOWED_WRITE_PATHS = Set.of(
            "/api/users/login",
            "/api/users/logout",
            "/api/users/refresh-token",
            "/api/admin/emergency-readonly",
            "/api/settings/restore"
    );

    private final EmergencyModeService emergencyModeService;

    public EmergencyReadOnlyFilter(EmergencyModeService emergencyModeService) {
        this.emergencyModeService = emergencyModeService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String method = request.getMethod();
        boolean isWrite = HttpMethod.POST.matches(method)
                || HttpMethod.PUT.matches(method)
                || HttpMethod.PATCH.matches(method)
                || HttpMethod.DELETE.matches(method);

        String uri = request.getRequestURI();
        if (isWrite && !ALLOWED_WRITE_PATHS.contains(uri) && !uri.startsWith("/ws-erp")) {
            Map<String, Object> status = emergencyModeService.getStatus();
            if (Boolean.TRUE.equals(status.get("readOnly"))) {
                response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                response.setContentType("application/json");
                response.getWriter().write(
                        "{\"error\":\"SYSTEM_READ_ONLY\",\"message\":\"System is in Read-Only Emergency Mode ("
                        + status.get("reason")
                        + "). Viewing, printing invoices/challans, and exports remain available.\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
