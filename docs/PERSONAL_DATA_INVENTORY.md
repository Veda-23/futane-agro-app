# Futane Agro ERP — Personal & Financial Data Inventory

> **Scope:** Schema and code scan of all personal and sensitive financial fields stored or processed by Futane Agro ERP.
> **Note:** Legal retention periods, Aadhaar necessity, and statutory interpretations are marked **"needs professional confirmation"** for review with the Owner, CA, and legal counsel.

---

## 1. Personal & Sensitive Data Inventory

| Table | Field(s) | Purpose | Who Can See (By Role) | Where It Appears |
| :--- | :--- | :--- | :--- | :--- |
| `t_hr_employee` | `emp_name`, `emp_contact`, `address` | Staff directory & attendance/payroll | `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `ACCOUNTANT` (`OPERATOR`/`VIEWER` blocked) | Employees screen, Salaries, Audit logs (on edit) |
| `t_hr_employee` | `salary` | Contracted monthly base wage | `SUPER_ADMIN`, `ADMIN`, `ACCOUNTANT`, `MANAGER` | Employees screen, Salaries screen, Payslip PDF (excluded from general exports without role permission) |
| `t_hr_employee` | `aadhaar_no` | Employee KYC | Masked (`XXXX XXXX 1234`) by default; unmasked reveal restricted to `SUPER_ADMIN`/`ADMIN` & logged | Employees dossier (masked by default; excluded from Excel exports) |
| `t_hr_employee` | `bank_account` | Salary bank disbursement | Encrypted at rest (`AttributeEncryptor` AES-256-GCM); masked by default; reveal logged | Employees dossier (excluded from Excel exports) |
| `t_hr_salary` | `amount`, `paid_date`, `emp_id` | Monthly salary payouts | `SUPER_ADMIN`, `ADMIN`, `ACCOUNTANT`, `MANAGER` | Salaries screen, Payslip PDF |
| `t_cfg_bank_profiles` | `account_holder_name`, `account_number`, `ifsc_code`, `upi_id` | Company bank/UPI profile | Masked (`XXXXXX1234`) by default; reveal restricted to `SUPER_ADMIN` & logged | Settings > Billing & Banks, Tax Invoice PDF |
| `t_crm_party` | `party_name`, `party_contact`, `party_address`, `email`, `gst_number` | Customer billing & GST invoicing | `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `ACCOUNTANT`, `VIEWER` | Parties, Sales, Invoices PDF, WhatsApp/SMS reminders |
| `t_crm_vendor` / `t_log_driver` | `contact`, `address`, `license_no` | Vendor procurement & transport dispatch | `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `OPERATOR` | Vendors, Drivers, Dispatch waybill |
| `t_core_user` | `username`, `email`, `mobile_number`, `mfa_phone_e164`, `password` (BCrypt) | Authentication & 2FA | `SUPER_ADMIN` (user directory; `password` is `WRITE_ONLY`) | Settings > User Access, MFA OTP SMS |

---

## 2. Aadhaar & Bank Account Encryption Migration Plan (Behind Flag)
- **Question for Owner / Legal**: Is storing the full 12-digit `aadhaar_no` legally necessary, or should only the **last 4 digits** be stored? *(Needs professional confirmation — Aadhaar Act regulations.)*
- **Feature Flag**: `privacy.aadhaar.encryption.enabled` (default `false` until migration).
- **Migration Plan**:
  1. Run pre-migration backup (`pg_dump ... > backups/pre-aadhaar-encrypt.sql`).
  2. Enable `AttributeEncryptor` on `aadhaar_no` (using `ENCRYPTION_KEY` from environment/secret manager, never stored in DB or repo) and run a one-time backfill script via `scripts/corrections/` with `--dry-run` first.
  3. Verify `GET /api/employees` returns masked `XXXX XXXX 1234` unless `unmask=true` by `SUPER_ADMIN`/`ADMIN` (logged in `audit_log`).

---

## 3. Retention & Deletion Policy (Needs CA / Legal Confirmation)
- **Invoices, Sales, Payments, Bank Ledgers**: **Archive only (never hard-deleted)** due to GST & Income Tax statutory retention requirements (**needs CA confirmation**, typically 6–8 years).
- **Employee Data After Leaving**: Retain payroll/tax records per labour & tax law (**needs CA/legal confirmation**); non-accounting KYC/contact fields can be anonymized on request via `POST /api/admin/privacy/erase-non-accounting`.
- **Audit Logs & Backups**: Audit log retention configurable in Settings > Governance; downloaded exports/backups should auto-expire off local/shared storage.

---

## 4. Legal Frameworks to Review with a Professional
1. **India's Digital Personal Data Protection Act (DPDP Act, 2023)** — *Needs professional confirmation* (consent, data principal rights for export/erasure, breach notification).
2. **Aadhaar (Targeted Delivery of Financial and Other Subsidies, Benefits and Services) Act & UIDAI masking rules** — *Needs professional confirmation* (whether full Aadhaar storage is permitted or last-4-digit storage is required).
3. **CGST / SGST Act & Income Tax Act record-keeping mandates** — *Needs CA confirmation* (minimum retention years for invoices, ledgers, and payment vouchers, overriding erasure requests).
