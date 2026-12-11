package com.futaneagro.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;

/**
 * High-precision HTTP Request Timing & Correlation ID Telemetry Filter.
 * <p>
 * Non-intrusively traces requests with MDC correlation IDs and attaches telemetry headers:
 * <ul>
 *   <li>{@code X-Correlation-ID} propagated across service hops and MDC logs.</li>
 *   <li>{@code X-Response-Time} and {@code Server-Timing} for browser & proxy APM.</li>
 *   <li>Automatic slow request surfacing threshold (>500ms).</li>
 * </ul>
 *
 * @author Futane Agro Core Architecture Team
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 5)
public class RequestTimingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestTimingFilter.class);
    @org.springframework.beans.factory.annotation.Value("${app.timing.slow-threshold-ms:200}")
    private long slowHttpThresholdMs;
    public static final String CORRELATION_ID_HEADER = "X-Correlation-ID";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        long startTime = System.currentTimeMillis();
        String uri = request.getRequestURI();
        String method = request.getMethod();

        // 1. Establish unique Correlation ID for distributed tracing
        String correlationId = request.getHeader(CORRELATION_ID_HEADER);
        if (correlationId == null || correlationId.trim().isEmpty()) {
            correlationId = UUID.randomUUID().toString();
        }

        MDC.put("correlationId", correlationId);
        response.setHeader(CORRELATION_ID_HEADER, correlationId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long duration = System.currentTimeMillis() - startTime;
            
            // Attach timing headers for browser devtools and proxy telemetry
            response.setHeader("X-Response-Time", duration + "ms");
            response.setHeader("Server-Timing", "app;dur=" + duration);

            int status = response.getStatus();

            if (status >= 500) {
                log.error("[HTTP 5XX] [{}] {} {} -> {} in {} ms",
                        correlationId, method, uri, status, duration);
            } else if (duration > slowHttpThresholdMs) {
                log.warn("[SLOW HTTP] [{}] {} {} -> {} took {} ms (exceeds {}ms threshold)",
                        correlationId, method, uri, status, duration, slowHttpThresholdMs);
            } else if (log.isDebugEnabled()) {
                log.debug("[HTTP METRIC] [{}] {} {} -> {} in {} ms", correlationId, method, uri, status, duration);
            }

            MDC.remove("correlationId");
        }
    }
}
