package com.futaneagro.security;

import ch.qos.logback.classic.PatternLayout;
import ch.qos.logback.classic.spi.ILoggingEvent;
import com.futaneagro.service.PiiScrubber;

/**
 * Logback layout safety net that masks Bearer tokens, JWTs, passwords,
 * Aadhaar numbers, bank account numbers, and card numbers before log output.
 */
public class PiiMaskingLayout extends PatternLayout {
    @Override
    public String doLayout(ILoggingEvent event) {
        return PiiScrubber.scrub(super.doLayout(event));
    }
}
