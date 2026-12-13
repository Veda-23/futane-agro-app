# Futane Agro ERP — Threat Model

> **Scope & Safety Notice:** This threat model is based on static architecture and source-code inspection of the Futane Agro ERP workspace. Never run active security tests against a live production system holding real customer or financial data.

---

## 1. Assets
1. **Invoices, Sales & Financial Ledgers:** GST invoices, payments, bank transactions, expenses, vendor bills, and fiscal period locks (`t_sls_*`, `t_pay_*`, `t_fin_*`, `t_core_locked_period`).
2. **Payroll & Employee Personal Data (PII/KYC):** Employee salaries, Aadhaar numbers, bank account numbers, IFSCs, mobile numbers, driver licenses (`t_hr_*`, `uploads/`).
3. **Customer & Vendor Data:** Party/vendor GSTINs, addresses, contact details, B2B storefront orders (`t_core_party`, `t_core_vendor`, `t_sls_customer_order`).
4. **API Keys & Webhooks:** Developer Hub API tokens (`t_core_api_keys`), outbound webhook endpoints & HMAC secrets (`t_core_webhooks`), Razorpay API & webhook secrets.
5. **Backups:** Encrypted/compressed PostgreSQL `pg_dump -Fc` + `uploads/` bundles (`backups/`).
6. **Credentials & Secrets:** `JWT_SECRET`, `APP_ENCRYPTION_KEY`, `DB_PASSWORD`, `ERP_BACKUP_KEY`, SMTP/Twilio/Firebase credentials, SSH private keys.
7. **Audit Log Integrity:** `t_core_security_audit_log`, `t_sys_audit_logs`, `RestoreDrillLog`, `PaperFormRegistry`.

---

## 2. Threat Actors
| Actor | Capability & Access |
|---|---|
| **Outsider on the Internet** | Unauthenticated access to public Nginx/API routes (`/api/users/login`, `/api/users/register`, `/api/v1/storefront/**`, `/api/webhooks/razorpay`, `/api/uploads/branding/**`, `/ws-erp/**`). |
| **Curious Employee** | Authenticated `VIEWER` or `OPERATOR` inside the LAN/VPN with a valid JWT. |
| **Compromised Low-Privilege Account** | Attacker holding a stolen `VIEWER`/`OPERATOR` JWT or session. |
| **Malicious Customer or Vendor** | Submits storefront orders, receives generated PDFs, WhatsApp/SMS messages, or payment links, and can tamper with buyer/item names. |
| **Departed Employee** | Former staff member whose account was disabled or who retained old refresh tokens, backups, or local files. |
| **Stolen Laptop** | Physical access to developer/admin machine (`oracle_key2.pem`, `.env`, `monitoring/.env`, browser `sessionStorage`/`localStorage`). |

---

## 3. Entry Points (Inventory from Code)
- **Authentication & User Lifecycle:** `/api/users/*` (`AuthController`), `/api/users/mfa/*` (`MfaAuthController`), `/api/admin/users/*` (`UserLifecycleController`).
- **Admin, Governance & Operations:** `/api/admin/*` (`AdminControlCenterController`), `/api/admin/governance/*` (`GovernanceMonitoringController`), `/api/admin/locked-periods/*` (`LockedPeriodController`), `/api/admin/privacy/*` (`PrivacyComplianceController`), `/api/system/*` (`SystemOperationsController`), `/api/audit-logs/*` (`AuditLogController`), `/api/dev/*` (`DevSeedController`).
- **Core ERP & Finance:** `/api/sales/*`, `/api/invoices/*`, `/api/parties/*`, `/api/payments/*`, `/api/expenses/*`, `/api/bank/*` (`SalesController`, `PartyController`, `PaymentLinkController`, `P2pController` `/api/p2p/*`).
- **Operations & Supply Chain:** `/api/production/*`, `/api/ppd/*`, `/api/ppm/*`, `/api/inventory/*`, `/api/raw-materials/*`, `/api/machines/*`, `/api/dispatch/*`, `/api/transports/*`, `/api/drivers/*`, `/api/employees/*`, `/api/salaries/*`, `/api/traceability/*` (`ProductionController`, `InventoryController`, `TransportController`, `EnterpriseController`, `HRController`, `TraceabilityController`).
- **Analytics, AI & Feedback:** `/api/dashboard/*` (`DashboardController`), `/api/bi/*` (`BiAnalyticsController`), `/api/adk/*` (`AdkCopilotController`), `/api/feedback/*` (`FeedbackReportController`), `/api/adoption/*` (`AdoptionAnalyticsController`).
- **Public Storefront & Webhooks:** `/api/v1/storefront/*` (`StorefrontPublicController`), `/api/erp/web-orders/*` (`ErpWebOrdersController`), `/api/webhooks/razorpay` (`RazorpayWebhookController`).
- **Files, Imports & Backups:** `/api/uploads/*` (`UploadController`), `/api/data-import/*` (`DataImportController`), `/api/dashboard/import` (`DashboardController`), `/api/settings/backup/bundle` & `/api/settings/backups/download/{filename}` (`BcpDrController`).
- **Real-Time & Actuator:** `/ws-erp/**` (STOMP/SockJS `/topic/updates`, `/app/**`), `/actuator/**` (Nginx blocks `/actuator/` publicly; Spring restricts non-health/info/prometheus to `SUPER_ADMIN`).

---

## 4. Threat Matrix (Asset × Actor × Entry Point × Existing Control × Gap)

| Asset | Actor | Entry Point | Existing Control | Gap / Residual Risk |
|---|---|---|---|---|
| **Credentials & Sessions** | Outsider / Compromised User | `POST /api/users/login`, `/register`, `/refresh-token` | BCrypt(12), 5-fail lockout (30m), `RateLimitingService`, JWT HS256 (15m), `TokenBlacklistService`, `getRemoteAddr()` IP resolution, `DISABLED`/`PENDING_APPROVAL` check on refresh. | Existing 15-min access JWT remains valid until expiry after account disablement unless explicitly blacklisted on disable. |
| **Invoices & Financial Ledgers** | Curious / Compromised Employee | `GET /api/sales/**`, `/invoices/**`, `/bank/**`, `/payments/**` | Write endpoints restricted to `ACCOUNTANT`/`ADMIN`/`SUPER_ADMIN`; `LockedPeriodService` blocks closed-period edits; `DocSequenceService` row-locks numbering. | `SecurityConfig` permits `GET /api/**` to all authenticated roles (including `VIEWER`/`OPERATOR`), exposing financial read endpoints unless further restricted. |
| **Payroll & Employee PII (Aadhaar, Bank)** | Curious Employee | `GET /api/employees/**`, `/salaries/**`, `/api/admin/privacy/**` | `SecurityConfig` restricts `/api/employees/**` & `/salaries/**` to `SUPER_ADMIN`/`ADMIN`/`MANAGER`/`ACCOUNTANT`; `PrivacyComplianceController` masks bank digits and audits reveals; `AttributeEncryptor` uses AES-GCM. | No automated CSV/Excel formula-injection (`=`, `+`, `-`, `@`) neutralization on all export paths verified dynamically yet. |
| **Customer & Order Data** | Malicious Customer / Outsider | `/api/v1/storefront/orders`, `/track/{orderNumber}` | Rate limiting added on `POST /orders` and `GET /track/{orderNumber}`; `quick-otp` stub disabled (`410 Gone`). | Order tracking by `orderNumber` is unauthenticated (`permitAll`); predictable order numbers could allow status enumeration. |
| **API Keys & Webhooks** | Compromised Admin / Outsider | `/api/admin/api-keys`, `/api/admin/webhooks`, `/api/webhooks/razorpay` | `ApiKey.apiKey` `@JsonIgnore`, `WebhookConfig.secretToken` `WRITE_ONLY`, `SecureRandom` key generation, SSRF URL validation on `createWebhook`, constant-time HMAC + replay check on Razorpay. | Developer Hub `ApiKey` tokens are stored unhashed in DB (`t_core_api_keys.api_key`) and no auth filter currently validates or enforces `ApiKey` scopes (`read:sales`, etc.). |
| **Backups & Uploads** | Outsider / Compromised Admin | `/api/uploads/**`, `/api/settings/backups/download/{filename}`, `/api/data-import/**` | Magic-byte + zip-slip checks (`FileSecurityService`), canonical path checks, `Content-Disposition: attachment`, SVG `CSP: sandbox`, `?confirm=true` + `SUPER_ADMIN` on backup download, `AES-256-GCM` backup encryption. | Backup encryption requires `ERP_BACKUP_KEY` to be configured in env; otherwise backups are stored as plain `.zip`. |
| **Real-Time Events** | Outsider | `/ws-erp/**` (`/topic/updates`) | Allowed origins restricted to `app.cors.allowed-origins` (no wildcard `*`). | STOMP `CONNECT`/`SUBSCRIBE` does not yet enforce JWT authentication because frontend `WebSocketService` initializes before login. |
| **Secrets & Host Keys** | Stolen Laptop / Insider | Project root, `monitoring/.env`, `oracle_key2.pem` | `.env`, `monitoring/.env`, and `*.pem` are excluded from Git (`.gitignore`); `gitleaks` configured in CI. | `oracle_key2.pem` sits in workspace root and `monitoring/.env` contains plaintext `SMTP_PASSWORD`/`GF_ADMIN_PASSWORD` on disk. |
| **Audit Log Integrity** | Compromised Admin / Frontend Bug | `/api/audit-logs/**`, `audit-logs.component.ts` | `/api/audit-logs/**` restricted to `SUPER_ADMIN`; fake frontend fallback logs removed. | Append-only DB immutability (e.g., PostgreSQL trigger/role denying `DELETE`/`UPDATE` on audit tables) not verified at DB level. |
