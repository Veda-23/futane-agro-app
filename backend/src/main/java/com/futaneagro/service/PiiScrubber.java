package com.futaneagro.service;

import java.util.regex.Pattern;

/**
 * Strips or masks sensitive tokens, passwords, Aadhaar numbers, bank account numbers,
 * and payment card numbers from diagnostic payloads before persistence or issue export.
 */
public final class PiiScrubber {

    private static final Pattern BEARER_PATTERN = Pattern.compile("(?i)Bearer\\s+[A-Za-z0-9\\-._~+/]+=*");
    private static final Pattern JWT_PATTERN = Pattern.compile("eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}");
    private static final Pattern SECRET_KV_PATTERN = Pattern.compile("(?i)(\"?(?:password|passwd|pwd|secret|token|jwtToken|apiKey|authorization|razorpay_signature)\"?\\s*[:=]\\s*\"?)([^\"\\s,&}]+)");
    private static final Pattern AADHAAR_PATTERN = Pattern.compile("\\b(\\d{4})[\\s-]?(\\d{4})[\\s-]?(\\d{4})\\b");
    private static final Pattern CARD_PATTERN = Pattern.compile("\\b(?:\\d{4}[\\s-]?){3}(\\d{4})\\b");
    private static final Pattern BANK_CTX_PATTERN = Pattern.compile("(?i)(account(?:No|Number|_no)?|acct(?:No)?|bankAccount)\\s*[:=]\\s*\"?\\d{6,14}(\\d{4})\"?");

    private PiiScrubber() {}

    public static String scrub(String input) {
        if (input == null || input.isEmpty()) {
            return input;
        }
        String out = BEARER_PATTERN.matcher(input).replaceAll("Bearer [REDACTED]");
        out = JWT_PATTERN.matcher(out).replaceAll("[JWT_REDACTED]");
        out = SECRET_KV_PATTERN.matcher(out).replaceAll("$1[REDACTED]");
        out = CARD_PATTERN.matcher(out).replaceAll("XXXX-XXXX-XXXX-$1");
        out = AADHAAR_PATTERN.matcher(out).replaceAll("XXXX XXXX $3");
        out = BANK_CTX_PATTERN.matcher(out).replaceAll("$1=XXXXXX$2");
        return out;
    }
}
