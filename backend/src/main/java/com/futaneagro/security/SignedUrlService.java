package com.futaneagro.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;

/**
 * Generates and validates HMAC-SHA256 expiring signed URLs for file downloads
 * and shared document links so external links automatically expire.
 */
@Service
public class SignedUrlService {

    private static final String HMAC_ALGO = "HmacSHA256";
    private final byte[] secretBytes;

    public SignedUrlService(
            @Value("${app.encryption.key:}") String encryptionKey,
            @Value("${jwt.secret:}") String jwtSecret) {
        String material = (encryptionKey != null && !encryptionKey.isBlank()) ? encryptionKey : jwtSecret;
        if (material == null || material.isBlank()) {
            material = "futane-ephemeral-signing-fallback";
        }
        this.secretBytes = material.getBytes(StandardCharsets.UTF_8);
    }

    public String signResource(String resourceKey, long ttlSeconds) {
        long clampedTtl = Math.max(30L, Math.min(ttlSeconds, 7 * 24 * 3600L));
        long expires = Instant.now().getEpochSecond() + clampedTtl;
        String sig = computeHmac(resourceKey + ":" + expires);
        return "expires=" + expires + "&sig=" + sig;
    }

    public boolean verifyResource(String resourceKey, Long expires, String sig) {
        if (resourceKey == null || expires == null || sig == null || sig.isBlank()) {
            return false;
        }
        if (Instant.now().getEpochSecond() > expires) {
            return false;
        }
        String expected = computeHmac(resourceKey + ":" + expires);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                sig.getBytes(StandardCharsets.UTF_8));
    }

    private String computeHmac(String payload) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGO);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGO));
            byte[] raw = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign resource URL", e);
        }
    }
}
