# Forensic UI Findings — Futane Agro ERP

**Execution Date:** 2026-12-17  
**Browser Engine:** Playwright Chromium (`1366x800`, `1920x1080`, `1440x900`, `1280x720`, `1024x768`, `768x1024`, `390x844`)  
**Console Errors Observed:** `0` | **HTTP 4xx/5xx Errors Observed:** `0`

## Summary of Rendered Measurements
- **Global Shell:** Header height `56px`; all utility icon buttons (`Report a Problem`, `Toggle Theme`, `System Telemetry`, `Notifications`, `Language`, `Profile`) uniformly `36x36px`; `Auto-Sync` pill `58x30px`; `0` horizontal page overflow across all 25 modules.
- **KPI Cards:** Uniform `84px` height across all 18 operational/finance modules (`Monthly Summary` through `Reports & Export`); `98px` on `Dashboard`; `131–132px` on `Analytics`/`Audit Logs`; `72px` on `Problem Reports`/`Adoption`/`Settings`.
- **Tables:** Uniform `42px` header height across all ERP data tables; `Billing Hub` A4 document table uses `33px` compact print header intentionally.
- **Icons & Emojis:** `0` Unicode emojis (`\u{1F300}-\u{1FAFF}`, `\u{2600}-\u{27BF}`) found in any Angular `.html` or `.ts` file; Bootstrap Icons (`bi-*`) used consistently.
- **Performance & Security Hardening Verified:**
  - `jwt.interceptor.ts` trimmed `bypass-tunnel-reminder`, `Pragma`, and `X-Request-Timestamp` preflight headers and clears `swr_*` from `sessionStorage` on `401`.
  - `api.service.ts` clears `swr_*` on login/logout, skips `sessionStorage` persistence for `/employees`, `/salaries`, `/bank-transactions`, `/users`, retries only `0/502/503/504` after `300ms`, and guards `http://localhost:3000` Grafana checks to localhost only.
  - `SecurityConfig.java` caches CORS preflight `OPTIONS` for `86400s` (24h).
