package com.futaneagro.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Indian GSTIN format, mod-36 checksum validation, and deterministic blind-index hashing.
 */
public final class GstValidationUtil {

    private static final Pattern GSTIN_PATTERN =
            Pattern.compile("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$");
    private static final String CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final String HASH_SALT = "FUTANE_AGRO_GST_BLIND_INDEX_V1";

    private GstValidationUtil() {}

    /** Normalizes a GSTIN string (trimmed, uppercase). Returns null if blank. */
    public static String normalize(String gstin) {
        if (gstin == null) return null;
        String trimmed = gstin.trim().toUpperCase(Locale.ROOT);
        return trimmed.isEmpty() ? null : trimmed;
    }

    /** Validates 15-char Indian GSTIN format and mod-36 check digit. */
    public static boolean isValidGstin(String gstin) {
        String norm = normalize(gstin);
        if (norm == null || !GSTIN_PATTERN.matcher(norm).matches()) {
            return false;
        }
        int factor = 2;
        int sum = 0;
        int n = CHARSET.length();
        for (int i = norm.length() - 2; i >= 0; i--) {
            int codePoint = CHARSET.indexOf(norm.charAt(i));
            if (codePoint < 0) return false;
            int digit = factor * codePoint;
            factor = (factor == 2) ? 1 : 2;
            digit = (digit / n) + (digit % n);
            sum += digit;
        }
        int checkCodePoint = (n - (sum % n)) % n;
        return norm.charAt(14) == CHARSET.charAt(checkCodePoint);
    }

    /** Computes a deterministic SHA-256 hex digest for encrypted GSTIN duplicate detection. */
    public static String computeBlindIndex(String gstin) {
        String norm = normalize(gstin);
        if (norm == null) return null;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((HASH_SALT + ":" + norm).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
