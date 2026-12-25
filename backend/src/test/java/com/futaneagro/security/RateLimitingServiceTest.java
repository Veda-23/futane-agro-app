package com.futaneagro.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitingServiceTest {

    @Test
    void enforcesThresholdAndComputesRetryAfter() {
        RateLimitingService service = new RateLimitingService();
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.42");

        RateLimitingService.Action action = RateLimitingService.Action.OTP_VERIFY; // 5 / 60s
        for (int i = 0; i < action.maxAttempts; i++) {
            assertFalse(service.isRateLimited(req, action), "Attempt " + (i + 1) + " should be allowed");
        }
        assertTrue(service.isRateLimited(req, action), "Attempt exceeding maxAttempts must be blocked");

        long retryAfter = service.getRetryAfterSeconds(req, action);
        assertTrue(retryAfter >= 1 && retryAfter <= 60, "Expected Retry-After in [1, 60], got: " + retryAfter);
    }

    @Test
    void resetClearsRateLimitForIdentifier() {
        RateLimitingService service = new RateLimitingService();
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.99");

        RateLimitingService.Action action = RateLimitingService.Action.REGISTER; // 5 / 60s
        for (int i = 0; i <= action.maxAttempts; i++) {
            service.isRateLimited(req, action);
        }
        assertTrue(service.isRateLimited(req, action));

        service.reset("10.0.0.99", action);
        assertFalse(service.isRateLimited(req, action), "Request should be allowed after reset");
    }

    @Test
    void isolatesDifferentClientIps() {
        RateLimitingService service = new RateLimitingService();
        MockHttpServletRequest ipA = new MockHttpServletRequest();
        ipA.setRemoteAddr("192.168.1.10");
        MockHttpServletRequest ipB = new MockHttpServletRequest();
        ipB.setRemoteAddr("192.168.1.20");

        for (int i = 0; i <= RateLimitingService.Action.OTP_VERIFY.maxAttempts; i++) {
            service.isRateLimited(ipA, RateLimitingService.Action.OTP_VERIFY);
        }
        assertTrue(service.isRateLimited(ipA, RateLimitingService.Action.OTP_VERIFY));
        assertFalse(service.isRateLimited(ipB, RateLimitingService.Action.OTP_VERIFY), "Different IP must not be blocked");
    }
}
