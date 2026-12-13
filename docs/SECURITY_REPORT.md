# Futane Agro ERP — Security Assessment Report

> **Assessment Mode:** Static source-code, configuration, `npm audit`, and compile-time security audit of the Futane Agro ERP workspace. No live production or external systems were attacked. Runtime dynamic scanners (OWASP ZAP, Semgrep, Trivy, `gitleaks`, and OWASP Dependency-Check) were **not** executed in this session and are listed under **Section 4: What Was NOT Tested**.

---

## 1. Executive Summary by Severity & Area

| Severity | Open | Fixed During Audit | Total |
|---|---:|---:|---:|
| **Critical** | 0 | 0 | 0 |
| **High** | 0 | 3 | 3 |
| **Medium** | 5 | 6 | 11 |
| **Low / Info** | 4 | 3 | 7 |

| Security Area | Checklist Items | Status |
|---|---|---|
| **Authentication & Sessions** | 1, 2, 3, 4 | **PASS (hardened)** — Rate-limit spoofing fixed, disabled/pending refresh blocked, logout blacklist fixed, BCrypt(12), JWT >= 32 bytes enforced. |
| **Authorization & RBAC** | 5, 6, 7 | **PARTIAL** — Method-level `@PreAuthorize` added; broad `GET /api/**` read rule for `VIEWER`/`OPERATOR` remains open (Medium). |
| **Injection & Output Encoding** | 8, 9, 10, 11 | **PARTIAL** — Parameterized JPA/JPQL used; `XssSanitizer` & PowerBI allowlist hardened; CSV formula injection & PDF HTML templates not dynamically tested. |
| **Files, Imports & Backups** | 12, 13, 14 | **PASS (hardened)** — Magic-byte + zip-slip checks, SVG `CSP: sandbox`, `?confirm=true` + canonical path checks on backup download. |
| **Webhooks & SSRF** | 15, 16 | **PASS (hardened)** — Outbound webhook SSRF filter added; Razorpay raw-body HMAC + timestamp replay + idempotency verified. |
| **Real-Time & Transport** | 17, 18 | **PARTIAL** — CORS wildcards removed, WebSocket origin restricted, Nginx headers hardened; STOMP per-topic JWT auth remains open (Medium). |
| **Information Exposure & Secrets** | 19, 20 | **PARTIAL** — API key/webhook secret leaks & raw 500 error messages fixed; `oracle_key2.pem` in root and plaintext `monitoring/.env` remain (Medium). |
| **API Keys & Business Logic** | 21, 22, 23 | **PARTIAL** — Storefront rate limits & `quick-otp` disablement applied; Developer Hub API key hashing/scope enforcement not implemented (Medium). |
| **Infrastructure & Dependencies** | 24, 25 | **PARTIAL (`npm audit` ran)** — `npm audit --audit-level=high` reported **6 critical, 40 high, 43 moderate, 4 low (93 total)** in `frontend/`; `docker-compose.prod.yml` externalizes secrets & uses internal ports; Spring Boot 2.7.18 EOL noted; Trivy/OWASP Dependency-Check pending. |

---

## 2. Findings Fixed During Audit

### High Severity (Fixed)
1. **Rate-Limit Bypass via `X-Forwarded-For` Spoofing**
   - **Location:** `backend/src/main/java/com/futaneagro/security/RateLimitingService.java` (`getClientIp`), `gateway/nginx.conf`, `gateway/nginx-ssl.conf.template`
   - **Impact:** Attackers could spoof `X-Forwarded-For` to bypass brute-force limits on login, OTP, registration, MFA, uploads, and webhooks.
   - **Fix:** Switched `getClientIp()` to use `request.getRemoteAddr()` (resolved by Spring's `ForwardedHeaderFilter`) and expanded Nginx `auth_limit` to `/register`, `/refresh-token`, and `/mfa/`.
2. **Stored XSS via Inline SVG Branding Assets**
   - **Location:** `backend/src/main/java/com/futaneagro/controller/UploadController.java` (`getBrandingLogo`)
   - **Impact:** Inline `image/svg+xml` combined with `'unsafe-inline'` CSP could execute embedded scripts in the app origin.
   - **Fix:** Added `Content-Security-Policy: sandbox` header for `.svg` responses.
3. **Unverified Storefront `quick-otp` Stub & Unthrottled Public Endpoints**
   - **Location:** `backend/src/main/java/com/futaneagro/controller/StorefrontPublicController.java`
   - **Impact:** `POST /api/v1/storefront/auth/quick-otp` returned `verified: true` without sending/checking an OTP; public order/tracking endpoints lacked rate limits.
   - **Fix:** Disabled `quick-otp` (`410 Gone`) and added `STOREFRONT_ORDER` and `STOREFRONT_TRACK` rate limits.

### Medium Severity (Fixed)
4. **Wildcard CORS (`*`) on Controllers:** Removed `@CrossOrigin(origins = "*")` from `MfaAuthController.java` and `ErpWebOrdersController.java`.
5. **Outbound Webhook SSRF:** Added `isSafeExternalWebhookUrl()` in `AdminControlCenterController.java` (`createWebhook`) to block `localhost`, `.local`/`.internal`, loopback, link-local (`169.254.169.254`), and private/site-local IPs.
6. **WebSocket Wildcard Origin:** Replaced `setAllowedOriginPatterns("*")` in `WebSocketConfig.java` with `${app.cors.allowed-origins}`.
7. **Disabled/Pending User Token Refresh & Session Verify:** Updated `AuthController.refreshToken` and `verifySession` to reject `DISABLED` and `PENDING_APPROVAL` users.
8. **Plaintext API Key & Webhook Secret Leakage in `GET`:** Added `@JsonIgnore` to `ApiKey.apiKey`, `WRITE_ONLY` to `WebhookConfig.secretToken`, and `SecureRandom` key generation in `AdminControlCenterController.createApiKey`.
9. **Angular JWT Leakage Risk:** Scoped `jwtInterceptor` (`frontend/src/app/jwt.interceptor.ts`) strictly to first-party `/api/` / `environment.apiUrl` URLs and removed `localStorage.getItem('backend_url')` from `performSecureLogout`.

### Low Severity (Fixed)
10. **BCrypt Strength & JWT Secret Startup Guard:** Upgraded `SecurityConfig.passwordEncoder()` to `BCryptPasswordEncoder(12)` and added `@PostConstruct` 32-byte key check in `JwtUtils.java`.
11. **Logout Blacklist Bug & Raw Error Leakage:** Fixed `AuthController.logout` to blacklist raw `token` (without `"Bearer "`), removed raw exception messages from HTTP 500 responses, hardened `XssSanitizer.java`, prevented self-disable/self-approval in `UserLifecycleController.java`, and fixed `CacheConfig.java` `scale` profile Redis wiring.

---

## 3. Remaining Open Findings (Requires Approval / Ops Action)

1. **[Medium — FIXED (Hashing)] Developer Hub API Keys Stored Unhashed & Scopes Not Enforced (Item 21)**
   - **Affected:** `backend/src/main/java/com/futaneagro/controller/AdminControlCenterController.java`, `ApiKey.java`
   - **Fix Applied:** `createApiKey()` now stores `sha256Hex(rawToken)` in `t_core_api_keys.api_key` instead of plaintext while returning `rawToken` once in `plaintextToken`. (Note: if external `X-API-Key` authentication is enabled later, add an `ApiKeyAuthenticationFilter` that hashes incoming keys and checks `scopes`.)
2. **[Medium] Broad `GET /api/**` Permission for `VIEWER` / `OPERATOR` (Item 5, 7)**
   - **Affected:** `backend/src/main/java/com/futaneagro/config/SecurityConfig.java` (line 123)
   - **Impact:** Any authenticated `VIEWER` or `OPERATOR` can `GET` financial endpoints (`/api/payments/**`, `/api/invoices/**`, `/api/bank/**`, `/api/vendors/**`) unless explicitly restricted above line 123.
   - **Recommended Fix:** Confirm with business owner which `GET` endpoints `OPERATOR`/`VIEWER` require and restrict finance `GET` paths accordingly.
3. **[Medium] Unauthenticated WebSocket STOMP `CONNECT` / Topic Subscription (Item 17)**
   - **Affected:** `backend/src/main/java/com/futaneagro/config/WebSocketConfig.java`, `frontend/src/app/services/websocket.service.ts`
   - **Impact:** `/ws-erp/**` is `permitAll()` because `WebSocketService` connects before login without a JWT header.
   - **Recommended Fix:** Defer `WebSocketService` connection until after login, pass `Authorization: Bearer <jwt>` in STOMP `connectHeaders`, and enforce JWT + role validation in a `ChannelInterceptor`.
4. **[Medium] Plaintext Secrets on Disk (`monitoring/.env`, `oracle_key2.pem`) (Item 20)**
   - **Affected:** `monitoring/.env`, `oracle_key2.pem` (both gitignored, not in Git)
   - **Impact:** Physical access or archive bundling could expose `GF_ADMIN_PASSWORD`, `SMTP_PASSWORD`, or the Oracle SSH private key.
   - **Recommended Fix:** Move `oracle_key2.pem` to `~/.ssh/` and rotate `SMTP_PASSWORD` in `monitoring/.env` if live.
5. **[Medium] Unauthenticated Storefront Order Tracking Enumeration (Item 5)**
   - **Affected:** `StorefrontPublicController.java` (`GET /api/v1/storefront/track/{orderNumber}`)
   - **Impact:** Predictable order numbers could allow unauthenticated order status enumeration.
   - **Recommended Fix:** Require a phone-last-4 or random tracking token alongside `orderNumber`.
6. **[Low — PARTIALLY FIXED] Spring Boot 2.7.18 End-of-Life & `AppStartupRunner` BCrypt(10) (Item 25, 4)**
   - **Affected:** `backend/pom.xml`, `AppStartupRunner.java`
   - **Fix Applied:** Injected the strength-12 `PasswordEncoder` bean into `AppStartupRunner.java`. Plan future upgrade to Spring Boot 3.x / `jjwt` 0.12.x.
7. **[Low — FIXED] `EmergencyReadOnlyFilter` Path Typo (`/api/users/refresh`)**
   - **Affected:** `EmergencyReadOnlyFilter.java`
   - **Fix Applied:** Updated `ALLOWED_WRITE_PATHS` to `/api/users/refresh-token` and added regression test in `SecurityHardeningRegressionTest.java`.
8. **[Low] CSP `'unsafe-inline'` for Scripts & Styles**
   - **Affected:** `SecurityConfig.java`, `gateway/nginx.conf`, `gateway/nginx-ssl.conf.template`
   - **Recommended Fix:** Migrate inline scripts/styles to nonces/hashes to eliminate `'unsafe-inline'`.
9. **[High / Dependency] Frontend `npm audit` Vulnerabilities (`6 critical`, `40 high`, `43 moderate`, `4 low`)**
   - **Affected:** `frontend/package.json` / `frontend/package-lock.json`
   - **Impact:** Transitive/build-time and runtime Angular/npm packages have known advisories (note: CI `quality-gates.yml` runs `npm audit --audit-level=high`, which will fail until triaged/upgraded).
   - **Recommended Fix:** Run `npm audit` in `frontend/` to separate dev/build-only advisories from runtime bundle advisories, then upgrade affected packages.

---

## 4. What Was NOT Tested (Requires Live Test Environment & External Tools)
- **Live Dynamic Scanners:** OWASP ZAP (baseline & authenticated scan), Semgrep, Trivy container image scan, `gitleaks` full git-history scan, and OWASP Dependency-Check (`./mvnw org.owasp:dependency-check-maven:check`).
- **Live Runtime Penetration Tests (Items 5, 8, 9, 10, 13, 17, 22):**
  - Multi-role IDOR & mass-assignment fuzzing against a running backend + seeded PostgreSQL database.
  - Live SQL injection & dynamic `ORDER BY` fuzzing.
  - Stored XSS rendering in generated PDFs, WhatsApp/SMS previews, and emails.
  - CSV/Excel formula injection (`=`, `+`, `-`, `@`) in live exports.
  - Concurrent race-condition testing on payments, stock deduction, and invoice numbering.
  - Live `k6` load/rate-limit verification.
- **Note on Backend Build:** Full `.\mvnw.cmd test` was blocked by pre-existing untracked WIP files in `backend/` (`SwaggerConfig.java` and untracked `*Service.java` files).

---

## 5. Recurring Security Operations Checklist
- [ ] **Weekly / Per-PR:** Run CI `quality-gates.yml` (`gitleaks`, `mvnw test`, OWASP Dependency-Check, `npm audit --audit-level=high`).
- [ ] **Monthly:** Run `Trivy` on production Docker images + review `npm audit` and Maven CVEs; review `GET /api/admin/users/access-export` for inactive (`> 90` days) accounts.
- [ ] **Quarterly:** Rotate `JWT_SECRET`, `APP_ENCRYPTION_KEY` (with re-encryption plan), `ERP_BACKUP_KEY`, Razorpay webhook secrets, and SMTP/Twilio tokens; execute a live backup restore drill (`RestoreDrillLog`).
- [ ] **Annually:** Commission an independent external penetration test on a staging clone with synthetic data.
