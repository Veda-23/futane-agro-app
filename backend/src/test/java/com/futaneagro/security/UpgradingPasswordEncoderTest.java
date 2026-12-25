package com.futaneagro.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;

class UpgradingPasswordEncoderTest {

    private final UpgradingPasswordEncoder encoder = new UpgradingPasswordEncoder(16, 32, 1, 19456, 2);

    @Test
    void encodesNewPasswordsWithArgon2idAndVerifies() {
        String encoded = encoder.encode("StrongPass#2026");
        assertTrue(encoded.startsWith("{argon2}$argon2id$"), "Expected {argon2}$argon2id$ prefix, got: " + encoded);
        assertTrue(encoder.matches("StrongPass#2026", encoded));
        assertFalse(encoder.matches("WrongPass#2026", encoded));
        assertFalse(encoder.upgradeEncoding(encoded), "Fresh Argon2id hash should not require upgrade");
    }

    @Test
    void verifiesLegacyPrefixlessBcryptAndFlagsUpgrade() {
        BCryptPasswordEncoder legacy = new BCryptPasswordEncoder(10);
        String legacyHash = legacy.encode("LegacyPass123!");

        assertTrue(encoder.matches("LegacyPass123!", legacyHash));
        assertFalse(encoder.matches("WrongPass123!", legacyHash));
        assertTrue(encoder.upgradeEncoding(legacyHash), "Legacy BCrypt hash must be flagged for upgrade to Argon2id");
    }

    @Test
    void verifiesPrefixedBcryptAndFlagsUpgrade() {
        BCryptPasswordEncoder legacy = new BCryptPasswordEncoder(12);
        String prefixedHash = "{bcrypt}" + legacy.encode("PrefixedPass123!");

        assertTrue(encoder.matches("PrefixedPass123!", prefixedHash));
        assertFalse(encoder.matches("WrongPass123!", prefixedHash));
        assertTrue(encoder.upgradeEncoding(prefixedHash), "Prefixed {bcrypt} hash must be flagged for upgrade to Argon2id");
    }

    @Test
    void handlesNullAndEmptySafely() {
        assertFalse(encoder.matches("anything", null));
        assertFalse(encoder.matches("anything", ""));
        assertFalse(encoder.upgradeEncoding(null));
        assertFalse(encoder.upgradeEncoding(""));
    }
}
