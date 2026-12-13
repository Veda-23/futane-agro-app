# Futane Agro ERP — Security Hygiene & Quarterly Rotation Checklist

## 1. Automated & Configured Controls
- **Dependency Scanning in CI**: OWASP Dependency-Check (`backend/pom.xml`) and `npm audit` (Part 8 CI gates).
- **No Default / Hardcoded Passwords**: Credentials and `JWT_SECRET` / `ENCRYPTION_KEY` loaded from `.env` / secret manager; temporary user passwords enforce `forcePasswordChange = true`.
- **Brute-Force Lockout**: 5 failed login attempts lock account for 30 minutes (`AuthController`).
- **Session Timeout & Revocation**: 15-minute JWT access tokens + 7-day rotating refresh tokens + server-side `TokenBlacklistService` on logout.
- **Transport & Headers**: HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Frame-Options: DENY`, `Content-Security-Policy`, `CORS` allow-list, and IP rate limits (`RateLimitingService`).
- **Log Scrubbing**: `PiiScrubber` + Logback masking safety net (`PiiMaskingLayout`) scrub Bearer tokens, JWTs, passwords, Aadhaar, and bank/card numbers.

## 2. Quarterly Secret Rotation Checklist
- [ ] Rotate `JWT_SECRET` (minimum 64 chars) during scheduled maintenance window.
- [ ] Rotate `ENCRYPTION_KEY` (`AES-256-GCM`) using key-versioning / re-encryption runbook.
- [ ] Rotate PostgreSQL `DB_PASSWORD` and update `.env` / secret manager.
- [ ] Rotate `RAZORPAY_KEY_SECRET` & `RAZORPAY_WEBHOOK_SECRET`, `TWILIO_AUTH_TOKEN`, `WHATSAPP_CLOUD_TOKEN`, and `SMTP_PASSWORD`.
- [ ] Run `GET /api/admin/users/access-export` and disable inactive (`>90 days`) accounts.
