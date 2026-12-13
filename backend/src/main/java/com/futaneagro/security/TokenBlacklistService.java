package com.futaneagro.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Hardened JWT token deny-list service supporting both "lite" (in-memory) and "scale" (Redis) profiles.
 *
 * SECURITY IMPROVEMENTS:
 * 1. Stores SHA-256 token hash + expiry TTL — entries auto-expire to prevent unbounded memory growth.
 * 2. Under "scale" profile (app.security.token-blacklist.store=redis), uses Redis SETEX with TTL
 *    for shared revocation across horizontal backend instances.
 * 3. Under "lite" profile (app.security.token-blacklist.store=in-memory), uses bounded ConcurrentHashMap.
 */
@Service
public class TokenBlacklistService {

    private static final Logger log = LoggerFactory.getLogger(TokenBlacklistService.class);
    private static final String REDIS_PREFIX = "jwt:denylist:";

    @Value("${app.security.token-blacklist.store:in-memory}")
    private String storeMode;

    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;

    /**
     * Maps token-hash → expiry time (epoch millis) for in-memory ("lite") mode.
     */
    private final ConcurrentHashMap<String, Long> blacklistedTokens = new ConcurrentHashMap<>();

    private boolean useRedis() {
        return "redis".equalsIgnoreCase(storeMode) && redisTemplate != null;
    }

    /**
     * Add a token to the deny-list.
     * @param token  Raw JWT (with or without "Bearer " prefix)
     * @param expiryMs Epoch millis when the token naturally expires
     */
    public void blacklistToken(String token, long expiryMs) {
        String raw = stripBearer(token);
        if (raw == null || raw.isBlank()) return;

        String hash = sha256Hex(raw);
        long ttlMs = Math.max(1000L, expiryMs - System.currentTimeMillis());

        if (useRedis()) {
            try {
                redisTemplate.opsForValue().set(REDIS_PREFIX + hash, "1", Duration.ofMillis(ttlMs));
                log.info("JWT blacklisted in Redis (hash={}..., ttlMs={})", hash.substring(0, 8), ttlMs);
                return;
            } catch (Exception e) {
                log.warn("Redis deny-list write failed, falling back to in-memory: {}", e.getMessage());
            }
        }
        blacklistedTokens.put(hash, expiryMs);
        log.info("JWT blacklisted in-memory (hash={}...)", hash.substring(0, 8));
    }

    public void blacklistToken(String token) {
        blacklistToken(token, System.currentTimeMillis() + 86_400_000L);
    }

    /**
     * Returns true if the token is on the deny-list and hasn't expired.
     */
    public boolean isBlacklisted(String token) {
        String raw = stripBearer(token);
        if (raw == null || raw.isBlank()) return false;

        String hash = sha256Hex(raw);
        if (useRedis()) {
            try {
                Boolean exists = redisTemplate.hasKey(REDIS_PREFIX + hash);
                if (Boolean.TRUE.equals(exists)) {
                    return true;
                }
            } catch (Exception e) {
                log.warn("Redis deny-list read failed, checking in-memory fallback: {}", e.getMessage());
            }
        }

        Long expiry = blacklistedTokens.get(hash);
        if (expiry == null) return false;

        if (System.currentTimeMillis() > expiry) {
            blacklistedTokens.remove(hash);
            return false;
        }
        return true;
    }

    /**
     * Scheduled cleanup — runs every 15 minutes to evict entries whose
     * natural JWT expiry has passed. Prevents unbounded memory growth.
     */
    @Scheduled(fixedRate = 900_000)
    public void evictExpiredEntries() {
        long now = System.currentTimeMillis();
        int before = blacklistedTokens.size();
        blacklistedTokens.entrySet().removeIf(e -> e.getValue() < now);
        int removed = before - blacklistedTokens.size();
        if (removed > 0) {
            log.debug("Blacklist cleanup: removed {} expired entries, {} remaining", removed, blacklistedTokens.size());
        }
    }

    public int blacklistSize() {
        return blacklistedTokens.size();
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    private String stripBearer(String token) {
        if (token == null) return null;
        return token.startsWith("Bearer ") ? token.substring(7).trim() : token.trim();
    }

    private String sha256Hex(String input) {
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : bytes) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (java.security.NoSuchAlgorithmException e) {
            // SHA-256 is guaranteed to be available in any JVM
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
