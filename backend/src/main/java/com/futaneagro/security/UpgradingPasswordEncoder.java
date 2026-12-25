package com.futaneagro.security;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;

/**
 * Zero-downtime PasswordEncoder that:
 * <ul>
 *   <li>Hashes all new passwords using <b>Argon2id</b> ({@code {argon2}$argon2id$...}).</li>
 *   <li>Continues to verify existing {@code {bcrypt}} hashes and legacy prefix-less
 *       BCrypt hashes ({@code $2a$}, {@code $2b$}, {@code $2y$}) seamlessly.</li>
 *   <li>Signals {@link #upgradeEncoding(String)} for any non-Argon2id hash so
 *       {@code AuthController} transparently re-hashes passwords on successful login.</li>
 * </ul>
 */
public class UpgradingPasswordEncoder implements PasswordEncoder {

    public static final String ARGON2_ID = "argon2";
    public static final String BCRYPT_ID = "bcrypt";
    private static final String ARGON2_PREFIX = "{" + ARGON2_ID + "}";

    private final DelegatingPasswordEncoder delegatingEncoder;
    private final BCryptPasswordEncoder legacyBcryptEncoder;
    private final Argon2PasswordEncoder argon2Encoder;

    public UpgradingPasswordEncoder(int saltLength, int hashLength, int parallelism, int memoryKiB, int iterations) {
        this.argon2Encoder = new Argon2PasswordEncoder(saltLength, hashLength, parallelism, memoryKiB, iterations);
        this.legacyBcryptEncoder = new BCryptPasswordEncoder(12);

        Map<String, PasswordEncoder> encoders = new HashMap<>();
        encoders.put(ARGON2_ID, this.argon2Encoder);
        encoders.put(BCRYPT_ID, this.legacyBcryptEncoder);

        this.delegatingEncoder = new DelegatingPasswordEncoder(ARGON2_ID, encoders);
    }

    @Override
    public String encode(CharSequence rawPassword) {
        return delegatingEncoder.encode(rawPassword);
    }

    @Override
    public boolean matches(CharSequence rawPassword, String encodedPassword) {
        if (encodedPassword == null || encodedPassword.isEmpty()) {
            return false;
        }
        // Support existing legacy BCrypt hashes stored without a {bcrypt} prefix
        if (isLegacyBcryptHash(encodedPassword)) {
            return legacyBcryptEncoder.matches(rawPassword, encodedPassword);
        }
        return delegatingEncoder.matches(rawPassword, encodedPassword);
    }

    @Override
    public boolean upgradeEncoding(String encodedPassword) {
        if (encodedPassword == null || encodedPassword.isEmpty()) {
            return false;
        }
        if (!encodedPassword.startsWith(ARGON2_PREFIX)) {
            return true;
        }
        String rawArgon2Hash = encodedPassword.substring(ARGON2_PREFIX.length());
        return argon2Encoder.upgradeEncoding(rawArgon2Hash);
    }

    private boolean isLegacyBcryptHash(String encodedPassword) {
        return encodedPassword.startsWith("$2a$")
            || encodedPassword.startsWith("$2b$")
            || encodedPassword.startsWith("$2y$");
    }
}
