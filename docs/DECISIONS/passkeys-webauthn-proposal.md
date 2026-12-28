# ADR Proposal: Opt-In Passkeys (WebAuthn / FIDO2)

- **Status:** Proposed *(awaiting owner approval before DB migration)*
- **Feature Flag:** `auth.passkeys.enabled=false` (default OFF — existing password + Argon2id + Firebase MFA and Capacitor Android login flows remain completely unaffected)

## 1. Recommended Library (Spring Boot `2.7.18` / Java 17 Compatible)
- **`com.webauthn4j:webauthn4j-core`** (or `com.yubico:webauthn-server-core`) — lightweight, no Spring Security 6 upgrade required.

## 2. Proposed Database Table (Needs Explicit Approval Before Adding Entity)
```sql
CREATE TABLE t_sec_passkey_credentials (
    id              VARCHAR(36) PRIMARY KEY,
    user_id         VARCHAR(36) NOT NULL REFERENCES users(id),
    credential_id   VARCHAR(512) NOT NULL UNIQUE,
    public_key_cose BYTEA NOT NULL,
    sign_count      BIGINT NOT NULL DEFAULT 0,
    label           VARCHAR(100), -- e.g. "Vedant Laptop TouchID"
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    last_used_at    TIMESTAMP,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_passkey_user ON t_sec_passkey_credentials(user_id);
```

## 3. Endpoints (All Rate-Limited & Behind `auth.passkeys.enabled=true`)
- `POST /api/users/passkeys/register/options` *(authenticated)* — returns challenge + RP ID (`futaneagro.com` / `localhost`).
- `POST /api/users/passkeys/register/verify` *(authenticated)* — verifies attestation, saves public key.
- `POST /api/users/passkeys/login/options` *(permitAll, rate-limited)* — returns assertion challenge.
- `POST /api/users/passkeys/login/verify` *(permitAll, rate-limited)* — verifies signature + `sign_count`, issues existing JWT/refresh tokens.

## 4. Security Rules
- Challenges stored with short TTL (`120s`), single-use (Redis in `scale`, bounded Caffeine cache in `lite`).
- Never remove password + Argon2id or MFA recovery codes (passkeys are an *additional* passwordless option).
- Browser requirement: HTTPS in prod (`localhost` allowed in dev).
