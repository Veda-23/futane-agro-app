package com.futaneagro.security;

import com.futaneagro.service.EmergencyModeService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Regression tests for security hardening fixes:
 * - X-Forwarded-For rate-limit spoofing defense
 * - XSS sanitizer coverage for SVG, data:text/html, and event handlers
 * - JWT secret minimum length enforcement
 * - EmergencyReadOnlyFilter refresh-token allowlist and 503 enforcement
 */
class SecurityHardeningRegressionTest {

    @Test
    void rateLimiterIgnoresSpoofedXForwardedForHeader() {
        RateLimitingService service = new RateLimitingService();
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("198.51.100.42");
        request.addHeader("X-Forwarded-For", "203.0.113.99, 10.0.0.1");

        assertEquals("198.51.100.42", service.getClientIp(request));
    }

    @Test
    void xssSanitizerStripsSvgDataUriAndEventHandlers() {
        String dirty = "<svg onload=alert(1)>hello</svg><a href=\"data:text/html,<script>alert(1)</script>\">x</a>";
        String clean = XssSanitizer.sanitize(dirty);

        assertFalse(clean.toLowerCase().contains("<svg"));
        assertFalse(clean.toLowerCase().contains("onload="));
        assertFalse(clean.toLowerCase().contains("data:text/html"));
        assertFalse(clean.toLowerCase().contains("<script"));
    }

    @Test
    void jwtUtilsRejectsWeakSecretUnder32Bytes() {
        JwtUtils jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "secret", "too-short-secret");
        ReflectionTestUtils.setField(jwtUtils, "expiration", 900_000L);

        assertThrows(IllegalStateException.class, jwtUtils::validateSecretStrength);
    }

    @Test
    void jwtUtilsAcceptsStrongSecretAndValidatesToken() {
        JwtUtils jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "secret", "0123456789abcdef0123456789abcdef");
        ReflectionTestUtils.setField(jwtUtils, "expiration", 900_000L);
        jwtUtils.validateSecretStrength();

        String token = jwtUtils.generateToken("alice", "ADMIN");
        assertTrue(jwtUtils.validateToken(token, "alice"));
    }

    @Test
    void emergencyReadOnlyAllowsRefreshTokenAndBlocksOtherMutations() throws Exception {
        EmergencyModeService modeService = mock(EmergencyModeService.class);
        when(modeService.getStatus()).thenReturn(Map.of("readOnly", true, "reason", "DR Drill"));

        EmergencyReadOnlyFilter filter = new EmergencyReadOnlyFilter(modeService);

        MockHttpServletRequest refreshReq = new MockHttpServletRequest("POST", "/api/users/refresh-token");
        MockHttpServletResponse refreshRes = new MockHttpServletResponse();
        filter.doFilter(refreshReq, refreshRes, new MockFilterChain());
        assertEquals(200, refreshRes.getStatus());

        MockHttpServletRequest writeReq = new MockHttpServletRequest("POST", "/api/sales");
        MockHttpServletResponse writeRes = new MockHttpServletResponse();
        filter.doFilter(writeReq, writeRes, new MockFilterChain());
        assertEquals(503, writeRes.getStatus());
        assertTrue(writeRes.getContentAsString().contains("SYSTEM_READ_ONLY"));
    }
}
