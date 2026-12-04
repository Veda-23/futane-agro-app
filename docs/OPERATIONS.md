# Futane Agro ERP — Operations Ownership, Vendors & Bus Factor

## 1. Ownership Matrix
| Area | Primary Owner | Backup Owner | Escalation |
| :--- | :--- | :--- | :--- |
| Business & Statutory Sign-Off | Business Owner | Plant Manager | Chartered Accountant (GST/Tax) |
| Releases, CI & Backups | Tech Lead / DevOps | Backend Developer | `docs/RELEASE_PROCESS.md` |
| Daily S1/S2 Triage | Tech On-Call | Super Admin | `docs/TRIAGE_PROCESS.md` |
| User Approvals & Leavers | Super Admin | Business Owner | `docs/USER_LIFECYCLE.md` |

## 2. Vendor Accounts & Credential Locations *(Names Systems Only — Never Secrets)*
| Vendor / System | Purpose | Where Credentials Live | Renewal / Review Cadence |
| :--- | :--- | :--- | :--- |
| **Razorpay** | Payment links, QR & webhooks | `.env` / Production Secret Manager (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) | Quarterly rotation; check KYC annually |
| **Twilio** | OTP & operational SMS | `.env` / Secret Manager (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`) | Prepaid balance & DLT SMS Sender ID annual renewal |
| **WhatsApp Cloud API** | Customer & S1 alerts | `.env` / Secret Manager (`WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_ID`) | Meta Business verification & template review |
| **Firebase** | Phone 2FA (optional) | Firebase Service Account JSON path via env | Annual key review |
| **Domain, DNS & Hosting / TLS** | Public URL & HTTPS cert | Registrar / Cloud Console / Certbot | Annual domain renewal; TLS <14d alert |
| **PostgreSQL 16** | Primary database | `.env` / Secret Manager (`DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`) | Quarterly password rotation |

## 3. Bus Factor List & Mitigation Plan
| Single-Point Knowledge | Risk | Mitigation Plan |
| :--- | :--- | :--- |
| **Locked-out `SUPER_ADMIN` recovery** | Nobody can unlock or approve users if the sole Super Admin loses MFA/password | Documented in Runbook 02; designate a secondary Owner-held break-glass admin or offline recovery procedure |
| **Release & Rollback execution** | Only one developer knows how to package and roll back | Automated via `scripts/release.ps1` / `release.sh` & documented in `docs/RELEASE_PROCESS.md` |
| **Database restore & verification** | Fear of restoring onto production directly | Standardized in Runbook 05 ("restore to scratch DB first") + monthly drill |
| **GST / CA tax rules & e-invoicing credentials** | Statutory changes or GSP portal passwords held by one person | Recorded in `docs/PERSONAL_DATA_INVENTORY.md`, `ROADMAP.md`, and stored in shared Owner/CA vault |
| **Vendor portal logins (Razorpay/Twilio/DNS)** | Account recovery blocked if linked to one personal phone/email | Register business email/alias and store recovery codes in Owner-controlled password manager |
